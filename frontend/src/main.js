import "./style.css";
import { ethers } from "ethers";

const CONTRACT_ADDRESS = "0x014C1A28685906B1c72f561a3D6aA006533611cD";

const ABI = [
  "function chairperson() view returns(address)",
  "function giveRightToVote(address voter)",
  "function delegate(address to)",
  "function vote(uint proposal)",
  "function winningProposal() view returns(uint)",
  "function winnerName() view returns(bytes32)",
  "function proposals(uint) view returns(bytes32 name, uint voteCount)",
  "function voters(address) view returns(uint weight, bool voted, address delegate, uint vote)"
];

document.querySelector("#app").innerHTML = `
  <div class="app-bg">
    <div class="glow glow-1"></div>
    <div class="glow glow-2"></div>

    <div class="container">
      <header class="hero">
        <div class="hero-badge">Lab 13 • Decentralized Voting</div>
        <h1>Ballot Voting DApp</h1>
        <p class="hero-text">
          Красивая децентрализованная система голосования на основе смарт-контракта Ballot в сети BNB Testnet.
        </p>

        <div class="top-actions">
          <button id="connectBtn" class="primary-btn">Подключить MetaMask</button>
          <button id="refreshBtn" class="secondary-btn">Обновить данные</button>
        </div>

        <div class="wallet-card">
          <div>
            <span class="label">Аккаунт</span>
            <p id="account">Не подключен</p>
          </div>
          <div>
            <span class="label">Председатель</span>
            <p id="chairperson">Не загружен</p>
          </div>
        </div>
      </header>

      <section class="grid">
        <div class="card">
          <h2>Выдать право голоса</h2>
          <p class="subtext">Только председатель может выдать участнику право голоса.</p>
          <input id="voterAddress" placeholder="Введите адрес участника" />
          <button id="giveRightBtn" class="primary-btn full">Выдать право голоса</button>
        </div>

        <div class="card">
          <h2>Делегировать голос</h2>
          <p class="subtext">Передай свой голос другому адресу.</p>
          <input id="delegateAddress" placeholder="Введите адрес делегата" />
          <button id="delegateBtn" class="primary-btn full">Делегировать</button>
        </div>

        <div class="card">
          <h2>Проголосовать</h2>
          <p class="subtext">Выбери индекс предложения: 0, 1 или 2.</p>
          <input id="proposalIndex" type="number" min="0" max="2" placeholder="Например: 0" />
          <button id="voteBtn" class="primary-btn full">Отправить голос</button>
        </div>

        <div class="card">
          <h2>Определить победителя</h2>
          <p class="subtext">Система покажет имя победившего предложения.</p>
          <button id="winnerBtn" class="primary-btn full">Показать победителя</button>
          <div class="result-box">
            <span class="label">Результат</span>
            <p id="winnerResult">Пока не определён</p>
          </div>
        </div>
      </section>

      <section class="grid lower-grid">
        <div class="card wide">
          <h2>Предложения</h2>
          <p class="subtext">Текущие варианты голосования и количество голосов.</p>

          <div class="proposal-list">
            <div class="proposal-item">
              <div>
                <span class="proposal-index">0</span>
                <strong id="name0">Option 1</strong>
              </div>
              <div class="votes" id="votes0">0 голосов</div>
            </div>

            <div class="proposal-item">
              <div>
                <span class="proposal-index">1</span>
                <strong id="name1">Option 2</strong>
              </div>
              <div class="votes" id="votes1">0 голосов</div>
            </div>

            <div class="proposal-item">
              <div>
                <span class="proposal-index">2</span>
                <strong id="name2">Option 3</strong>
              </div>
              <div class="votes" id="votes2">0 голосов</div>
            </div>
          </div>
        </div>

        <div class="card">
          <h2>Статус</h2>
          <p class="subtext">Здесь показываются действия и ошибки.</p>
          <div class="status-box" id="status">Ожидание подключения...</div>
        </div>
      </section>
    </div>
  </div>
`;

let provider;
let signer;
let contract;
let currentAccount = null;

function setStatus(message, isError = false) {
  const status = document.getElementById("status");
  status.textContent = message;
  status.classList.toggle("error", isError);
}

function decodeBytes32(value) {
  try {
    return ethers.decodeBytes32String(value);
  } catch {
    return value;
  }
}

async function connectWallet() {
  try {
    if (!window.ethereum) {
      setStatus("MetaMask не установлен.", true);
      return;
    }

    await window.ethereum.request({ method: "eth_requestAccounts" });

    provider = new ethers.BrowserProvider(window.ethereum);
    signer = await provider.getSigner();
    contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

    currentAccount = await signer.getAddress();
    document.getElementById("account").textContent = currentAccount;

    setStatus("Кошелек успешно подключен.");
    await loadContractData();
  } catch (error) {
    setStatus("Ошибка подключения: " + (error.shortMessage || error.message), true);
  }
}

async function loadChairperson() {
  try {
    if (!contract) return;
    const chairperson = await contract.chairperson();
    document.getElementById("chairperson").textContent = chairperson;
  } catch (error) {
    setStatus("Ошибка загрузки председателя: " + (error.shortMessage || error.message), true);
  }
}

async function loadProposals() {
  try {
    if (!contract) return;

    for (let i = 0; i < 3; i++) {
      const proposal = await contract.proposals(i);
      const name = decodeBytes32(proposal.name);
      const votes = proposal.voteCount.toString();

      document.getElementById(`name${i}`).textContent = name;
      document.getElementById(`votes${i}`).textContent = `${votes} голосов`;
    }
  } catch (error) {
    setStatus("Ошибка загрузки предложений: " + (error.shortMessage || error.message), true);
  }
}

async function loadContractData() {
  await loadChairperson();
  await loadProposals();
}

async function giveRightToVote() {
  try {
    if (!contract) {
      setStatus("Сначала подключи MetaMask.", true);
      return;
    }

    const voter = document.getElementById("voterAddress").value.trim();
    if (!voter) {
      setStatus("Введите адрес участника.", true);
      return;
    }

    setStatus("Отправка транзакции на выдачу права голоса...");
    const tx = await contract.giveRightToVote(voter);
    await tx.wait();

    setStatus("Право голоса успешно выдано.");
  } catch (error) {
    setStatus("Ошибка: " + (error.shortMessage || error.reason || error.message), true);
  }
}

async function delegateVote() {
  try {
    if (!contract) {
      setStatus("Сначала подключи MetaMask.", true);
      return;
    }

    const delegateAddress = document.getElementById("delegateAddress").value.trim();
    if (!delegateAddress) {
      setStatus("Введите адрес делегата.", true);
      return;
    }

    setStatus("Отправка транзакции делегирования...");
    const tx = await contract.delegate(delegateAddress);
    await tx.wait();

    setStatus("Голос успешно делегирован.");
    await loadContractData();
  } catch (error) {
    setStatus("Ошибка: " + (error.shortMessage || error.reason || error.message), true);
  }
}

async function voteForProposal() {
  try {
    if (!contract) {
      setStatus("Сначала подключи MetaMask.", true);
      return;
    }

    const proposalIndex = document.getElementById("proposalIndex").value.trim();
    if (proposalIndex === "") {
      setStatus("Введите индекс предложения.", true);
      return;
    }

    setStatus("Отправка транзакции голосования...");
    const tx = await contract.vote(proposalIndex);
    await tx.wait();

    setStatus("Голос успешно отправлен.");
    await loadContractData();
  } catch (error) {
    setStatus("Ошибка: " + (error.shortMessage || error.reason || error.message), true);
  }
}

async function showWinner() {
  try {
    if (!contract) {
      setStatus("Сначала подключи MetaMask.", true);
      return;
    }

    const winner = await contract.winnerName();
    const decoded = decodeBytes32(winner);

    document.getElementById("winnerResult").textContent = decoded;
    setStatus("Победитель успешно определён.");
  } catch (error) {
    setStatus("Ошибка: " + (error.shortMessage || error.reason || error.message), true);
  }
}

document.getElementById("connectBtn").addEventListener("click", connectWallet);
document.getElementById("refreshBtn").addEventListener("click", loadContractData);
document.getElementById("giveRightBtn").addEventListener("click", giveRightToVote);
document.getElementById("delegateBtn").addEventListener("click", delegateVote);
document.getElementById("voteBtn").addEventListener("click", voteForProposal);
document.getElementById("winnerBtn").addEventListener("click", showWinner);

if (window.ethereum) {
  window.ethereum.on("accountsChanged", () => window.location.reload());
  window.ethereum.on("chainChanged", () => window.location.reload());
}