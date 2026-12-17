import { createRoot } from "react-dom/client";
import { useState } from "react";
import { Message, MessageBody, MessageContent } from "/src/components/ui/message.tsx";
import { MessageScroller } from "/src/components/ui/message-scroller.tsx";
import { ResponseStream } from "/src/components/ui/response-stream.tsx";
import "/src/index.css";

const history = Array.from({ length: window.count - 1 }, (_, index) => (
  <Message from={index % 2 ? "assistant" : "user"} key={index}>
    <MessageBody><MessageContent>Message {index + 1}</MessageContent></MessageBody>
  </Message>
));

function Conversation() {
  const [reply, setReply] = useState({ summary: "", text: "" });
  window.update = setReply;
  return (
    <MessageScroller labels={{ transcript: "Conversation", latest: "Latest" }}
      announcement={reply.summary} className="h-full">
      {history}
      <Message from="assistant">
        <MessageBody>
          <div>{reply.details}</div>
          <ResponseStream aria-live="off" text={reply.text} status={reply.done ? "complete" : "streaming"} />
        </MessageBody>
      </Message>
    </MessageScroller>
  );
}

createRoot(document.querySelector("main")).render(<Conversation />);
