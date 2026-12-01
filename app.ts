import type {IncomingMessage, ServerResponse} from "node:http";
import {Buffer} from "node:buffer";
import {addUser, deleteUser, getAllUsers, updateUser, type User} from "./src/model/users.js";
import {appEvents} from "./src/events.js";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises"

const MAX_BODY_BYTES = 1_000_000;

function sendJson(response: ServerResponse, statusCode: number, data: unknown) {
    response.writeHead(statusCode, {'Content-Type': 'application/json;charset=UTF-8'});
    response.end(JSON.stringify(data));
}

class PayloadTooLargeError extends Error {


}

function readJsonBody(request: IncomingMessage): Promise<unknown> {
    return new Promise((resolve, reject) => {
        const chunks: Buffer[] = [];
        let totalBytes = 0;
        let bodyIsTooLarge = false;
        request.on('data', (chunk: Buffer) => {
            totalBytes += chunk.length;
            if (totalBytes > MAX_BODY_BYTES) {
                bodyIsTooLarge = true;
                return;
            }
            chunks.push(chunk);
        })
        request.on('end', () => {
            if (bodyIsTooLarge) {
                reject(new PayloadTooLargeError("Request body is too large"));
                return;
            }
            try {
                const body = Buffer.concat(chunks).toString('utf8');
                resolve(JSON.parse(body) as unknown);
            } catch {
                reject(new Error("Request body must contains valid JSON"));
            }
        });
        request.on('error', reject);
    })

}

function isUser(value: unknown): value is User {
    if (typeof value !== 'object' || value === null) {
        return false;
    }
    const candidate = value as Record<string, unknown>;
    return typeof candidate.id === 'number' && Number.isInteger(candidate.id) &&
        candidate.id > 0 &&
        typeof candidate.username === 'string' &&
        candidate.username.trim() !== "";

}
//parseUserId
function parseUserId(path: string): number | null {
    const id = Number(path.replace("/api/users/", ""));
    if (!Number.isInteger(id) || id <= 0) {
        return null;
    }
    return id;
}
function isUsernameBody(value: unknown): value is { username: string } {
    if (typeof value !== 'object' || value === null) {
        return false;
    }
    const candidate = value as Record<string, unknown>;
    return typeof candidate.username === 'string' && candidate.username.trim() !== "";
}

appEvents.on("user:created", (user: User) => {
    console.log(`Created user ${user.username} with id ${user.id}`);
})

const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const routeKey = `${req.method} ${url.pathname}`;


    try {
        if (routeKey === "GET /api/hello") {
            const name = url.searchParams.get("name") ?? "guest";
            sendJson(res, 200, {message: `Hello ${name}!`});
            return;
        }
        if (routeKey === "GET /api/time") {
            sendJson(res, 200, {time: new Date().toLocaleString()});
            return;
        }
        if (routeKey === "GET /api/users") {
            sendJson(res, 200, getAllUsers());
            return;
        }

        //GET /
        if (routeKey === "GET /") {
            const html = await readFile("./public/index.html", "utf8");
            res.writeHead(200, {"Content-Type": "text/html; charset=utf-8"});
            res.end(html);
            return;
        }

        //GET /client.js
        if(routeKey==="GET /client.js"){
            const js = await readFile("./public/client.js","utf-8");
            res.writeHead(200,{"Content-Type": "application/javascript;charset=utf-8"});
                res.end(js);
                return;
        }

        //POST /api/users
        if (routeKey === "POST /api/users") {
            const contentType = req.headers["content-type"] ?? "";
            if (!contentType.toLowerCase().includes("application/json")) {
                sendJson(res, 415, { error: "Wrong content type. Must be application/json" });
                return;
            }

                const body = await readJsonBody(req);
                if (!isUser(body)) {
                    sendJson(res, 400, { error: "Wrong json format. Must contains id, username fields" });
                        return;
                    }

                    if (!addUser(body)) {
                        sendJson(res, 409, { error: "User with this id already exists"
                        });
                        return;
                    }

                    sendJson(res, 201, {
                        message: "User created",
                        user: { id: body.id, username: body.username.trim() }
                    });
                    return;
                }
        //PUT /api/users/:id
        if (routeKey.startsWith("PUT /api/users/")) {
            const id = parseUserId(url.pathname);
            if (id === null) {
                sendJson(res, 400, { error: "Invalid user id" });
                return;
            }

            const contentType = req.headers["content-type"] ?? "";
            if (!contentType.toLowerCase().includes("application/json")) {
                sendJson(res, 415, { error: "Wrong content type. Must be application/json" });
                return;
            }

                const body = await readJsonBody(req);
                if (!isUsernameBody(body)) {
                    sendJson(res, 400, { error: "Request body must contain non-empty username" });
                        return;
                    }

                    const updated = updateUser(id, body.username);
                    if (!updated) {
                        sendJson(res, 404, { error: "User not found" });
                        return;
                    }

                    sendJson(res, 200, { message: "User updated", user: updated });
                    return;
                }

        // delete /api/users/:id
        if (routeKey.startsWith("DELETE /api/users/")) {
            const id = parseUserId(url.pathname);
            if (id === null) {
                sendJson(res, 400, { error: "Invalid user id" });
                return;
            }

            const deleted = deleteUser(id);
            if (!deleted) {
                sendJson(res, 404, { error: "User not found" });
                return;
            }

            sendJson(res, 200, { message: "User deleted", user: deleted });
            return;
        }

    } catch (e) {
        if (e instanceof PayloadTooLargeError) {
            sendJson(res, 413, { error: e.message });
            return;
        }
        console.error(e);
    }
})

//server
const PORT = 3030
server.listen(PORT, "127.0.0.1", () => {
    console.log(`Server is running at http://127.0.0.1:${PORT}`);
});