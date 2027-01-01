import { post, sendOnce } from "./request";
import { setBootSource } from "./signIn";
import type { Boot } from "./types";

/** Never waits for a sign-in, because it is what tells whether there has been one. */
export function getBoot(): Promise<Boot> {
	return sendOnce<Boot>({ url: "workfolio.api.session.get_boot", method: "GET" });
}

export function signOut(): Promise<unknown> {
	return post("logout");
}

setBootSource(getBoot);
