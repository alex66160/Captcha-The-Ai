package com.captchatheai.backend.chat;

import java.time.Duration;
import java.time.Instant;
import java.util.Deque;
import java.util.UUID;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import com.captchatheai.backend.chat.exception.CannotChatException;
import com.captchatheai.backend.chat.exception.ChatCooldownException;
import com.captchatheai.backend.chat.exception.InvalidChatMessageException;
import com.captchatheai.backend.lobby.Lobby;
import com.captchatheai.backend.lobby.LobbyLookup;
import com.captchatheai.backend.lobby.LobbyPhase;
import com.captchatheai.backend.player.Player;
import com.captchatheai.backend.player.PlayerLookup;
import com.captchatheai.backend.player.PlayerStatus;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * The ChatService class allows players to send chat messages, broadcasts it to
 * other players, stores messages, and also allows the deletion of chat
 * messages.
 * 
 * @author Alex Liu
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ChatService {

	/** Cooldown duration for sending chat messages */
	private static final long CHAT_COOLDOWN_DURATION = 3;

	/** Maximum chat messages to store in the chat history of each lobby */
	private static final int MAX_CHAT_MESSAGES = 20;

	/** Maximum length for a chat message */
	private static final int MAX_CHAT_LENGTH = 100;

	private final LobbyLookup lobbyLookup;

	private final PlayerLookup playerLookup;

	private final SimpMessagingTemplate messagingTemplate;

	/**
	 * The sendChatMessage method receives a chat message from a player and checks
	 * if they are over the cooldown, and saves it into that lobby's chat history.
	 * Also broadcasts the message out to other players in the same lobby.
	 * 
	 * @param lobbyId  the lobby that the chat message was sent from
	 * @param playerId the player that sent the chat message
	 * @param message  the chat message that was sent
	 * @throws CannotChatException         if the lobby is not in a valid chat phase
	 *                                     or player is not in a valid player state
	 * @throws InvalidChatMessageException if the chat message is over 100
	 *                                     characters or is blank
	 * @throws ChatCoolDownException       if the player's cooldown has not ended
	 *                                     yet
	 */
	public void sendChatMessage(int lobbyId, UUID playerId, String message) {
		Lobby lobby = lobbyLookup.getLobbyById(lobbyId);
		synchronized (lobby) {

			Player player = playerLookup.getPlayerById(lobbyId, playerId);

			PlayerStatus playerStatus = player.getStatus();

			if (playerStatus == PlayerStatus.DISCONNECTED || playerStatus == PlayerStatus.HIDDEN) {
				throw new CannotChatException(
						"Lobby Id: " + lobbyId + ", Player State: " + playerStatus + ", Player Id: " + playerId
								+ ", Send Chat Denied: Player cannot chat if disconnected or hidden.");
			}

			if (lobby.getPhase() == LobbyPhase.INTERMISSION || lobby.getPhase() == LobbyPhase.STARTING) {
				throw new CannotChatException(
						"Lobby Id: " + lobbyId + ", Lobby Phase: " + lobby.getPhase() + ", Player Id: " + playerId
								+ ", Send Chat Denied: Player cannot chat during INTERMISSION or STARTING phase.");
			}

			if (message == null || message.length() > MAX_CHAT_LENGTH || message.isBlank()) {
				throw new InvalidChatMessageException("Lobby Id: " + lobbyId + ", Player Id: " + playerId
						+ ", Send Chat Denied: Message is over " + MAX_CHAT_LENGTH + " characters or is blank.");
			}
			// Make sure that the player's chat cooldown has finished

			if (player.getLastChatTime() != null
					&& Instant.now().isBefore(player.getLastChatTime().plusSeconds(CHAT_COOLDOWN_DURATION))) {

				double timeLeftOnCooldown = (Duration
						.between(Instant.now(), player.getLastChatTime().plusSeconds(CHAT_COOLDOWN_DURATION)).toMillis()
						/ 100) / 10.0;

				messagingTemplate.convertAndSend(
						"/queue/lobbies/" + lobbyId + "/chat-messages/errors/" + player.getSessionId(),
						new ChatCooldownErrorResponse(timeLeftOnCooldown));
				throw new ChatCooldownException("Lobby Id: " + lobbyId + ", Player Id: " + playerId
						+ ", Send Chat Denied: Player cooldown has not ended yet.");
			}
			player.setLastChatTime(Instant.now());

			Deque<ChatMessage> chatHistory = lobbyLookup.getLobbyById(lobbyId).getChatHistory();

			ChatMessage chatMessage = new ChatMessage(player.getName(), message,
					Duration.between(lobby.getGameStartTime(), Instant.now()).toSeconds());

			SentChatMessageBroadcast sentChatMessageBroadcast = new SentChatMessageBroadcast(player.getName(), message);

			// Only store chat messages for players that are alive.
			if (playerStatus == PlayerStatus.ALIVE) {
				if (chatHistory.size() >= MAX_CHAT_MESSAGES) {
					chatHistory.removeFirst();
				}
				chatHistory.addLast(chatMessage);
				// Broadcast messages that are made by alive players to the default chat and to
				// spectators, but do
				// not broadcast messages made by spectators to the default chat.
				messagingTemplate.convertAndSend("/topic/lobbies/" + lobbyId + "/chat-messages",
						sentChatMessageBroadcast);

			}
			if (playerStatus == PlayerStatus.SPECTATOR) {
				// Messages that are made by spectators should be seen
				// by spectators.
				messagingTemplate.convertAndSend("/topic/lobbies/" + lobbyId + "/spectators/chat-messages",
						sentChatMessageBroadcast);
			}

			log.info("Lobby Id: {}, Player Id: {}, Player State: {}, Chat message was successfully sent out.", lobbyId,
					playerId, playerStatus);
		}
	}

	/**
	 * The deleteChatHistory method deletes the chat history for a given lobby.
	 * 
	 * @param lobbyId the lobby to delete messages from
	 */
	public void deleteChatHistory(int lobbyId) {
		Lobby lobby = lobbyLookup.getLobbyById(lobbyId);
		synchronized (lobby) {
			lobby.getChatHistory().clear();
			log.info("Lobby Id: {}, Lobby Round: {}, Lobby Phase: {}, Chat history was successfully deleted.", lobbyId,
					lobby.getRoundCount(), lobby.getPhase());
		}
	}

}
