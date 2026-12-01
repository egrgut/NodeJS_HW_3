const helloForm = document.querySelector("#hello-form");
const nameInput = document.querySelector("#name");
const helloResult = document.querySelector("#hello-result");
const timeButton = document.querySelector("#time-button");
const timeResult = document.querySelector("#time-result");
const refreshButton = document.querySelector("#refresh-button");
const usersList = document.querySelector("#users");
const userForm = document.querySelector("#user-form");
const usernameInput = document.querySelector("#username");
const userResult = document.querySelector("#user-result");

async function getJson(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? `Request failed (${response.status})`);
  }
  return data;
}

helloForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  helloResult.textContent = "Загружаю…";
  try {
    const query = new URLSearchParams({ name: nameInput.value.trim() });
    const data = await getJson(`/api/hello?${query}`);
    helloResult.textContent = data.message;
  } catch (error) {
    helloResult.textContent = error.message;
  }
});

timeButton.addEventListener("click", async () => {
  timeResult.textContent = "Загружаю…";
  try {
    const data = await getJson("/api/time");
    timeResult.textContent = new Date(data.time).toLocaleString();
  } catch (error) {
    timeResult.textContent = error.message;
  }
});

async function loadUsers() {
  usersList.replaceChildren();
  const users = await getJson("/api/users");
  for (const user of users) {
    const item = document.createElement("li");
    item.textContent = `${user.username} (id: ${user.id})`;
    usersList.append(item);
  }
}

refreshButton.addEventListener("click", async () => {
  userResult.textContent = "Обновляю список…";
  try {
    await loadUsers();
    userResult.textContent = "Список обновлён.";
  } catch (error) {
    userResult.textContent = error.message;
  }
});

userForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const username = usernameInput.value.trim();
  if (!username) return;

  userResult.textContent = "Добавляю пользователя…";
  try {
    const users = await getJson("/api/users");
    const id = Math.max(0, ...users.map((user) => user.id)) + 1;
    const data = await getJson("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, username }),
    });
    userResult.textContent = `${data.message}: ${data.user.username} (id: ${data.user.id})`;
    usernameInput.value = "";
    await loadUsers();
  } catch (error) {
    userResult.textContent = error.message;
  }
});

loadUsers().catch((error) => {
  userResult.textContent = error.message;
});
