import {appEvents} from "../events.js";

export type User = {
    id: number;
    username: string;
}

const users: User[] = [
    {id: 1, username: "Alina"}
]

export function getAllUsers() {
    return [...users];
}

export function addUser(user: User): boolean {
    const alreadyExists = findUserById(user.id) !== undefined;
    if (alreadyExists)
        return false;
const newUser: User = {...user, username: user.username.trim()};
users.push(newUser);
appEvents.emit("user:created", newUser);
return true;
}

//find user by id
export function findUserById(id: number): User | undefined {
    return users.find((user) => user.id === id);}
//updateUser
export function updateUser(id: number, username: string): User | null {
    const user = findUserById(id);
    if (!user) {
        return null;
    }
    user.username = username.trim();
    appEvents.emit("user:updated", user);
    return user;
}

//delete user
export function deleteUser(id: number): User | null {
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
