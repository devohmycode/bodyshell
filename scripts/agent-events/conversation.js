import { createApp, h, shallowRef } from "vue";
import { i18n } from "/src/i18n";
import ChatMessage from "/src/components/ui/ChatMessage.vue";
import MessageScroller from "/src/components/ui/MessageScroller.vue";
import ResponseStream from "/src/components/ui/ResponseStream.vue";

const history = Array.from({ length: window.count - 1 }, (_, index) =>
  h(ChatMessage, { from: index % 2 ? "assistant" : "user", key: index }, () => "Message " + (index + 1)),
);

const reply = shallowRef({ summary: "", text: "" });
window.update = value => { reply.value = value; };
createApp({
  render: () => h(MessageScroller, { announcement: reply.value.summary, height: "340px" }, () => [
    ...history,
    h(ChatMessage, { from: "assistant" }, () => [
      h("div", reply.value.details),
      h(ResponseStream, { text: reply.value.text, status: reply.value.done ? "complete" : "streaming" }),
    ]),
  ]),
}).use(i18n).mount("main");
