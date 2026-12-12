import { expect, test } from "vitest";
import { findStart, makeLink, messagesAfter, readLink, type Update } from "./telegram";

const CODE = "a".repeat(32);
const u = (update_id: number, chat: number, text: string, extra = {}): Update => ({
  update_id,
  message: { chat: { id: chat, type: "private" }, from: { first_name: "Ana" }, text, ...extra },
});

test("a link only opens with the secret that signed it", () => {
  const link = makeLink(42, "secret");
  expect(readLink(link, "secret")).toBe(42);
  expect(readLink(link, "other")).toBeNull();
  expect(readLink(link.replace("42", "43"), "secret")).toBeNull();
  expect(readLink("42", "secret")).toBeNull();
  expect(readLink(undefined, "secret")).toBeNull();
});

test("only the chat that sent this page's code is linked", () => {
  const updates = [u(1, 7, `/start ${"b".repeat(32)}`), u(2, 8, "hello"), u(3, 9, `/start ${CODE}`)];
  expect(findStart(updates, CODE)).toEqual({ chatId: 9, updateId: 3, name: "Ana" });
  expect(findStart(updates, "c".repeat(32))).toBeNull();
});

test("group chats cannot be linked", () => {
  const group: Update = { update_id: 1, message: { chat: { id: -5, type: "group" }, text: `/start ${CODE}` } };
  expect(findStart([group], CODE)).toBeNull();
});

test("a linked page only sees its own chat's new messages, without commands", () => {
  const updates = [u(1, 9, "old"), u(2, 9, `/start ${CODE}`), u(3, 8, "someone else"), u(4, 9, "70 kg"), u(5, 9, "tired")];
  expect(messagesAfter(updates, 9, 2).map((x) => x.message!.text)).toEqual(["70 kg", "tired"]);
});
