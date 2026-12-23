import { lobbyContext } from "./LobbyContext.ts";
import { useContext } from "react";
import { type PlayerState } from "./LobbyTypes.ts";
import getAvatar from "../components/Avatars.ts";

/**
 * The PlayerList component displays all the players in a lobby such as ALIVE, HIDDEN, and SPECTATOR players
 * but not disconnected players.
 * @author Alex Liu
 */
function PlayerList() {
    const lobbyState = useContext(lobbyContext);
    if (lobbyState === null) {
        throw new Error("Lobby state is not supposed to be null");
    }

    const players: PlayerState[] = lobbyState.players;
    return (
        <div className="select-none flex flex-col bg-white rounded-sm border border-2 border-slate-300 text-gray-800">
            {/* 
            We use index to keep track of the elements in the map in between renders rather than storing something 
            like the playerIds since it would expose who the Ai player is when the backend sends that info to the frontend.
            */}
            {players.map((player, index) => (
                <div className="p-1 flex flex-row items-center justify-between">
                    {player.isSelf ? (
                        <p className="pl-1 text-blue-500 text-xl" key={index}>
                            {player.playerName} (You)
                        </p>
                    ) : (
                        <p className="pl-1 text-xl" key={index}>
                            {player.playerName}
                        </p>
                    )}

                    <img
                        src={getAvatar(player.playerAvatar)}
                        className="h-[50px] w-[50px]"
                        draggable={false}
                    ></img>
                </div>
            ))}
        </div>
    );
}

export default PlayerList;
