const CONTRACT_ADDRESS = "0xa32239a0201E2853D48D380EC5C8Ccb3497ef382";

const ABI = [
  "function verifyCertificate(uint256) view returns (bool)",
  "function getTotalCertificates() view returns (uint256)",
  "function getCertificate(uint256) view returns (uint256, string, string, string, uint256, bool, bool)"
];

let provider;
let signer;
let contract;

const connectButton = document.getElementById("connectWallet");
const verifyButton = document.getElementById("verifyButton");
const certificateInput = document.getElementById("certificateId");
const result = document.getElementById("result");

function showMessage(message) {
  result.style.display = "block";
  result.innerHTML = message;
}

async function connectWallet() {
  try {
    if (!window.ethereum) {
      alert("MetaMask belum terpasang.");
      return;
    }

    await window.ethereum.request({ method: "eth_requestAccounts" });

    const chainId = await window.ethereum.request({
      method: "eth_chainId"
    });

    if (chainId !== "0xaa36a7") {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: "0xaa36a7" }]
      });
    }

    provider = new ethers.BrowserProvider(window.ethereum);
    signer = await provider.getSigner();
    contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

    const address = await signer.getAddress();

    connectButton.textContent =
      address.slice(0, 6) + "..." + address.slice(-4);

    connectButton.classList.add("connected");

    document.getElementById("walletStatus").textContent = "Wallet Terhubung";

    loadTotalCertificates();

  } catch (error) {
    console.error(error);
    alert("Gagal menghubungkan wallet: " + error.message);
  }
}

async function loadTotalCertificates() {
  try {
    const total = await contract.getTotalCertificates();
    document.getElementById("totalCertificates").textContent =
      total.toString();
  } catch (error) {
    console.error("Gagal memuat total sertifikat:", error);
  }
}

async function verifyCertificate() {
  const id = certificateInput.value.trim();

  if (!id || !/^[0-9]+$/.test(id) || Number(id) <= 0) {
    showMessage("Masukkan ID sertifikat yang valid.");
    return;
  }

  try {
    if (!contract) {
      showMessage("Hubungkan MetaMask terlebih dahulu.");
      return;
    }

    verifyButton.disabled = true;
    verifyButton.textContent = "Memeriksa...";

    const valid = await contract.verifyCertificate(id);

    if (!valid) {
      showMessage("Sertifikat tidak ditemukan atau sudah dicabut.");
      return;
    }

    const cert = await contract.getCertificate(id);

    const date = new Date(Number(cert[4]) * 1000)
      .toLocaleString("id-ID");

    const ipfsLink = "https://ipfs.io/ipfs/" + cert[3];

    result.style.display = "block";
    result.innerHTML = `
      <h3>Sertifikat Berhasil Diverifikasi</h3>
      <p><strong>Status:</strong> ${cert[6] ? "Dicabut" : "Valid"}</p>
      <p><strong>ID Sertifikat:</strong> ${cert[0].toString()}</p>
      <p><strong>Nama Penerima:</strong> ${cert[1]}</p>
      <p><strong>Nama Sertifikat:</strong> ${cert[2]}</p>
      <p><strong>Tanggal Penerbitan:</strong> ${date}</p>
      <p><strong>IPFS CID:</strong> ${cert[3]}</p>
      <p><a href="${ipfsLink}" target="_blank" rel="noopener">Lihat Dokumen Sertifikat</a></p>
    `;

  } catch (error) {
    console.error("Detail error:", error);
    showMessage("Gagal membaca sertifikat: " + error.message);
  } finally {
    verifyButton.disabled = false;
    verifyButton.textContent = "Verify Sertifikat";
  }
}

connectButton.addEventListener("click", connectWallet);
verifyButton.addEventListener("click", verifyCertificate);

if (window.ethereum) {
  window.ethereum.on("accountsChanged", () => location.reload());
  window.ethereum.on("chainChanged", () => location.reload());
}