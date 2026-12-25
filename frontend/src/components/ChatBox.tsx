import { useEffect, useState, useContext } from "react";
import { useParams } from "react-router-dom";
import { subscribe, publish, getSessionId } from "./StompActions.ts";
import { lobbyContext } from "./LobbyContext.ts";
import { type StompSubscription } from "@stomp/stompjs";

type SendChatMessageCommand = { message: string };
type SentChatMessageBroadcast = { playerName: string; message: string };
// We need separate message types so that our ui can display different styling depending on what kind of message it is.
type MessageType = "ALIVE_PLAYER" | "SPECTATOR_PLAYER" | "ERROR";

const messageStyles: Record<MessageType, string> = {
    ALIVE_PLAYER: "text-gray-800",
    SPECTATOR_PLAYER: "text-gray-500",
    ERROR: "text-red-400",
};

type ChatMessage = {
    playerName: string | null;
    message: string;
    messageType: MessageType;
};
type ChatCooldownErrorResponse = { timeLeftOnCooldown: number };

const MAX_CHAT_MESSAGES_TO_DISPLAY = 20;

/**
 * The ChatBox component allows players to recieve chat messages and also send chat messages.
 * @author Alex Liu
 */
function ChatBox() {
    const lobbyId = useParams().lobbyId;
    const [messageToSend, setMessageToSend] = useState("");
    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

    const lobbyState = useContext(lobbyContext);

    if (lobbyState === null) {
        throw new Error("Lobby state is not supposed to be null");
    }
    // Get the current player status to determine if the player should be able
    // to see spectator chat. Keep in mind spectators can see the alive player chat and spectator chat,
    // but alive player are only able to see alive player chat.
    const currentPlayerStatus = lobbyState.players.filter(
        (player) => player.isSelf,
    )[0].playerStatus;

    // We subscribe to chat message errors so that the backend can send us a message if
    // the player has violated the cooldown and so that the player can know how much longer
    // they have left on their chat cooldown before they can send another message.
    useEffect(() => {
        const chatErrorSubscription = subscribe(
            `/queue/lobbies/${lobbyId}/chat-messages/errors/${getSessionId()}`,
            (message) => {
                const chatCooldownErrorResponse: ChatCooldownErrorResponse =
                    JSON.parse(message.body);

                const chatMessage: ChatMessage = {
                    playerName: null,
                    message: `Please wait ${chatCooldownErrorResponse.timeLeftOnCooldown} seconds before sending another message.`,
                    messageType: "ERROR",
                };
                // This just limits all messages displayed in the chatbox to 20.
                setChatMessages((prev) => {
                    if (prev.length === MAX_CHAT_MESSAGES_TO_DISPLAY) {
                        return [...prev.slice(1), chatMessage];
                    } else {
                        return [...prev, chatMessage];
                    }
                });
            },
        );

        return () => {
            chatErrorSubscription.unsubscribe();
        };
    }, [lobbyId]);

    // This represents the regular alive chat that all players are subscribed to in a lobby.
    useEffect(() => {
        const chatSubscription = subscribe(
            `/topic/lobbies/${lobbyId}/chat-messages`,
            (message) => {
                const sentChatMessageBroadcast: SentChatMessageBroadcast =
                    JSON.parse(message.body);

                const chatMessage: ChatMessage = {
                    playerName: `${sentChatMessageBroadcast.playerName}`,
                    message: `${sentChatMessageBroadcast.message}`,
                    messageType: "ALIVE_PLAYER",
                };
                // This just limits all messages displayed in the chatbox to 20.
                setChatMessages((prev) => {
                    if (prev.length === MAX_CHAT_MESSAGES_TO_DISPLAY) {
                        return [...prev.slice(1), chatMessage];
                    } else {
                        return [...prev, chatMessage];
                    }
                });
            },
        );

        return () => {
            chatSubscription.unsubscribe();
        };
    }, [lobbyId]);

    // This represents the spectator chat subscription if the player is a spectator.
    useEffect(() => {
        let spectatorChatSubscription: StompSubscription | null = null;
        if (currentPlayerStatus === "SPECTATOR") {
            spectatorChatSubscription = subscribe(
                `/topic/lobbies/${lobbyId}/spectators/chat-messages`,
                (message) => {
                    const sentChatMessageBroadcast: SentChatMessageBroadcast =
                        JSON.parse(message.body);
                    const chatMessage: ChatMessage = {
                        playerName: `${sentChatMessageBroadcast.playerName}`,
                        message: `${sentChatMessageBroadcast.message}`,
                        messageType: "SPECTATOR_PLAYER",
                    };
                    // This just limits all messages displayed in the chatbox to 20.
                    setChatMessages((prev) => {
                        if (prev.length === MAX_CHAT_MESSAGES_TO_DISPLAY) {
                            return [...prev.slice(1), chatMessage];
                        } else {
                            return [...prev, chatMessage];
                        }
                    });
                },
            );
        }

        return () => {
            spectatorChatSubscription?.unsubscribe();
        };
    }, [currentPlayerStatus, lobbyId]);

    return (
        <div className="flex flex-col justify-between w-full h-full bg-white rounded-sm border border-2 border-slate-300 text-gray-800">
            <div>
                {chatMessages.map((chatMessage) => (
                    <p
                        className={`text-[15px] break-words ${messageStyles[chatMessage.messageType]}`}
                    >
                        {chatMessage.playerName !== null && (
                            <span className="font-bold">
                                {chatMessage.playerName}:{" "}
                            </span>
                        )}
                        {chatMessage.message}
                    </p>
                ))}
            </div>

            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    publish<SendChatMessageCommand>(
                        `/app/lobbies/${lobbyId}/chat-messages`,
                        { message: messageToSend },
                    );
                    setMessageToSend("");
                }}
            >
                <div className="relative">
                    <input
                        className="pr-8 w-full border-2 border-gray-200 rounded-sm focus:outline-none focus:border-blue-200"
                        type="text"
                        value={messageToSend}
                        placeholder={"Enter Chat Message"}
                        maxLength={100}
                        disabled={
                            lobbyState.lobbyPhase === "INTERMISSION" ||
                            lobbyState.lobbyPhase === "STARTING"
                        }
                        onChange={(event) =>
                            setMessageToSend(event.target.value)
                        }
                    />
                    {/** For positioning the counter, dont use h-full, as with h-full the child sets its own height
                     * depending on the parent height, but the parent height is unknown, so it becomes h-auto
                     * and so h-full will not work properly.
                     */}
                    <p className="text-[15px] absolute inset-y-0 right-2 flex items-center">
                        {messageToSend.length}
                    </p>
                </div>
            </form>
        </div>
    );
}

export default ChatBox;
