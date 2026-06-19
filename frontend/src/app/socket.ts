import { io } from "socket.io-client";

const socket = io("http://127.0.0.1:3000", {
    withCredentials: true, // sends the session cookie
    autoConnect: false, // don't connect until user is logged in
});

export default socket;