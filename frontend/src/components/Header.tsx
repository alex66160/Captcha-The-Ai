import { useContext, useState, useEffect, useRef } from "react";
import { lobbyContext } from "./LobbyContext";
import { useParams, useNavigate } from "react-router-dom";
import { publish, disconnect } from "./StompActions";
import { SquareArrowLeftExit, VolumeX, Volume2 } from "lucide-react";

import answerTheme from "../assets/music/answer_theme.wav";
import discussTheme from "../assets/music/discuss_theme.wav";
import loseTheme from "../assets/music/lose_theme.wav";
import questionTheme from "../assets/music/question_theme.wav";
import startingTheme from "../assets/music/starting_theme.wav";
import votingTheme from "../assets/music/voting_theme.wav";
import winTheme from "../assets/music/win_theme.wav";

/**
 * The Header component is responsible for showing the header message which contains the seconds left for certain phases,
 * the round count, as well as allowing players to leave a lobby. The Header is also responsible for managing which song is
 * playing based off the current phase.
 * @author Alex Liu
 */
function Header() {
    const lobbyState = useContext(lobbyContext);
    const lobbyId = useParams().lobbyId;
    const navigate = useNavigate();
    if (lobbyState === null) {
        throw new Error("Lobby State was null in Header.");
    }
    if (lobbyId === undefined) {
        throw new Error("Lobby id was undefined in header.");
    }

    const [secondsLeftForPhase, setSecondsLeftForPhase] = useState(0);

    useEffect(() => {
        const phaseEndTimeInterval = setInterval(() => {
            setSecondsLeftForPhase(
                // We use math.max to avoid negative times (sometimes the timer may go over by a second),
                // and we use math.ceil to reduce the chances of the timer staying at zero for longer than a second.

                // The reason we dont do something like subtracting 1 to the secondsLeftForPhase after every second is so that
                // our timer doesnt drift due to inaccuracies, so we calculate it fresh every second from the phase end time to the current time
                // to make sure its as accurate as possible.
                Math.max(
                    0,
                    Math.ceil(
                        (new Date(lobbyState.phaseEndTime).getTime() -
                            Date.now()) /
                            1000,
                    ),
                ),
            );
        }, 100);

        return () => {
            clearInterval(phaseEndTimeInterval);
        };
    }, [lobbyState.phaseEndTime]);

    // Let headerMessage be a regular variable since its state is derived from lobbyState already, no need for useState
    // since it will make everything render twice
    let headerMessage = "";
    let audioToPlay = "";
    switch (lobbyState.lobbyPhase) {
        case "STARTING":
            headerMessage = `Game begins in ${secondsLeftForPhase} seconds`;
            audioToPlay = startingTheme;
            break;
        case "QUESTION":
            headerMessage = `Question writing ends in ${secondsLeftForPhase} seconds`;
            audioToPlay = questionTheme;
            break;
        case "ANSWER":
            headerMessage = `Answer writing ends in ${secondsLeftForPhase} seconds`;
            audioToPlay = answerTheme;
            break;
        case "DISCUSS":
            headerMessage = `Discussion ends in ${secondsLeftForPhase} seconds`;
            audioToPlay = discussTheme;
            break;
        case "VOTING":
            headerMessage = `Voting ends in ${secondsLeftForPhase} seconds`;
            audioToPlay = votingTheme;
            break;
        case "AI_PLAYER_WON":
            headerMessage = `Next game begins in ${secondsLeftForPhase} seconds`;
            audioToPlay = loseTheme;
            break;
        case "AI_PLAYER_FAILED_TO_RESPOND":
            headerMessage = `Game restarts in ${secondsLeftForPhase} seconds`;
            audioToPlay = winTheme;
            break;
        case "HUMAN_PLAYERS_WON":
            headerMessage = `Next game begins in ${secondsLeftForPhase} seconds`;
            audioToPlay = winTheme;
            break;
        case "NOT_ENOUGH_PLAYERS":
            headerMessage = `Game restarts in ${secondsLeftForPhase} seconds`;
            audioToPlay = loseTheme;
            break;
    }

    // We use an audio reference so that we are able to mute it and for cleanup.
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const [isMuted, setMuted] = useState(false);

    // We use audioToPlay instead of lobbyPhase as the depency here since we have more phases than
    // audio tracks, and so that we only change the audio when necessary. This also allows
    // us to let the audio pass over to other phases.
    useEffect(() => {
        if (audioToPlay === "") {
            return;
        } else {
            if (audioRef.current !== null) {
                audioRef.current.pause();
            } else {
                audioRef.current = new Audio();
            }
            audioRef.current.src = audioToPlay;
            audioRef.current.loop = true;
            audioRef.current.play();
        }
    }, [audioToPlay]);

    // Use a separate useEffect to pause the music if we leave a lobby
    useEffect(() => {
        return () => {
            audioRef.current?.pause();
            audioRef.current = null;
        };
    }, []);

    useEffect(() => {
        if (audioRef.current != null) {
            audioRef.current.muted = isMuted;
        }
    }, [isMuted]);

    return (
        <div className="relative flex flex-row border border-2 border-slate-300 rounded-sm w-full h-full bg-white text-gray-800 select-none">
            <button
                onClick={() => {
                    publish<null>(`/api/lobbies/${lobbyId}/leave`, null);
                    disconnect();
                    navigate("/");
                }}
            >
                <SquareArrowLeftExit className="h-[50px] w-[50px] hover:scale-[1.05] hover:text-red-600 active:scale-[0.95] transition" />
            </button>

            <p className="pl-[10px] self-center text-3xl">
                Round {lobbyState.roundCount}
            </p>
            <p className="pointer-events-none absolute w-full h-full flex items-center justify-center text-2xl">
                {headerMessage}
            </p>
            <div className="flex-1 flex justify-end items-center pr-[10px]">
                <button
                    onClick={() => {
                        setMuted((prev) => !prev);
                    }}
                >
                    {isMuted ? (
                        <VolumeX className="h-[50px] w-[50px] hover:scale-[1.05] hover:text-gray-600 active:scale-[0.95] transition" />
                    ) : (
                        <Volume2 className="h-[50px] w-[50px] hover:scale-[1.05] hover:text-gray-600 active:scale-[0.95] transition" />
                    )}
                </button>
            </div>
        </div>
    );
}

export default Header;
