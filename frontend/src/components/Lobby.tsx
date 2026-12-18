import PlayerList from "./PlayerList";
import GameScreen from "./GameScreen";
import ChatBox from "./ChatBox";
import Stats from "./Stats";
import LoadingScreen from "./LoadingScreen";
import Header from "./Header";
import { lobbyContext } from "./LobbyContext";
import { useContext, useEffect } from "react";
import { subscribe, getSessionId, disconnect } from "./StompActions";
import { useParams, useNavigate } from "react-router-dom";

/**
 * The Lobby component serves as a container for the header, playerlist, gamescreen, chatbox, and stats. It
 * is also responsible for listening to kick messages from the backend and navigates back to the home page
 * if it happens.
 * @author Alex Liu
 */
function Lobby() {
    const lobbyState = useContext(lobbyContext);
    const lobbyId = useParams().lobbyId;
    const navigate = useNavigate();
    useEffect(() => {
        subscribe(
            `/api/lobbies/${lobbyId}/disconnect/${getSessionId()}`,
            () => {
                disconnect();
                // Attach the kick message into the state so that the home page can use location.state
                // to determine that it got to the home page because the player was kicked.
                navigate("/", {
                    state: "You were kicked from the lobby for being AFK.",
                });
            },
        );
    }, [lobbyId, navigate]);

    return lobbyState === null ? (
        <LoadingScreen />
    ) : (
        <div className="flex items-center justify-center w-screen h-screen overflow-hidden">
            <div className="grid grid-cols-[200px_1fr_250px] grid-rows-[64px_1fr_64px] gap-1 min-h-[500px] min-w-[900px] max-h-[700px] max-w-[1100px] h-screen w-screen">
                <div className="col-start-1 col-end-4 row-start-1 row-end-2 border border-gray-300">
                    <Header />
                </div>
                <div className="col-start-1 col-end-2 row-start-2 row-end-3 border border-gray-300">
                    <PlayerList />
                </div>
                <div className="col-start-2 col-end-3 row-start-2 row-end-3 border border-gray-300">
                    <GameScreen />
                </div>
                <div className="col-start-3 col-end-4 row-start-2 row-end-3 border border-gray-300">
                    <ChatBox />
                </div>
                <div className="col-start-3 col-end-4 row-start-3 row-end-4 border border-gray-300">
                    <Stats />
                </div>
            </div>
        </div>
    );
}

export default Lobby;
