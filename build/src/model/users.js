import { appEvents } from "../events.js";
const users = [
    { id: 1, username: "Alina" }
];
export function getAllUsers() {
    return [...users];
}
export function addUser(user) {
    const alreadyExists = findUserById(user.id) !== undefined;
    if (alreadyExists)
        return false;
    const newUser = { ...user, username: user.username.trim() };
    users.push(newUser);
    appEvents.emit("user:created", newUser);
    return true;
}
//find user by id
export function findUserById(id) {
    return users.find((user) => user.id === id);
}
//updateUser
export function updateUser(id, username) {
    const user = findUserById(id);
    if (!user) {
        return null;
    }
    user.username = username.trim();
    appEvents.emit("user:updated", user);
    return user;
}
//delete user
export function deleteUser(id) {
    const index = users.findIndex((user) => user.id === id);
    if (index === -1) {
        return null;
    }
    const [deleted] = users.splice(index, 1);
    if (!deleted) {
        return null;
    }
    appEvents.emit("user:deleted", deleted);
    return deleted;
}
//# sourceMappingURL=users.js.map