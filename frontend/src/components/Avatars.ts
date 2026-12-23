import bear from "../assets/avatar/bear.svg";
import bird from "../assets/avatar/bird.svg";
import cat from "../assets/avatar/cat.svg";
import cow from "../assets/avatar/cow.svg";
import crab from "../assets/avatar/crab.svg";
import dog from "../assets/avatar/dog.svg";
import dolphin from "../assets/avatar/dolphin.svg";
import duck from "../assets/avatar/duck.svg";
import eagle from "../assets/avatar/eagle.svg";
import fox from "../assets/avatar/fox.svg";
import frog from "../assets/avatar/frog.svg";
import hamster from "../assets/avatar/hamster.svg";
import hidden from "../assets/avatar/hidden.svg";
import lion from "../assets/avatar/lion.svg";
import monkey from "../assets/avatar/monkey.svg";
import mouse from "../assets/avatar/mouse.svg";
import octopus from "../assets/avatar/octopus.svg";
import panda from "../assets/avatar/panda.svg";
import penguin from "../assets/avatar/penguin.svg";
import pig from "../assets/avatar/pig.svg";
import rabbit from "../assets/avatar/rabbit.svg";
import raccoon from "../assets/avatar/raccoon.svg";
import seal from "../assets/avatar/seal.svg";
import shark from "../assets/avatar/shark.svg";
import snake from "../assets/avatar/snake.svg";
import spectator from "../assets/avatar/spectator.svg";
import tiger from "../assets/avatar/tiger.svg";
import turtle from "../assets/avatar/turtle.svg";
import whale from "../assets/avatar/whale.svg";
import wolf from "../assets/avatar/wolf.svg";

import {type PlayerAvatar} from "../components/LobbyTypes";

// Map to store each avatar name to avatar path file mapping
const playerAvatarByAvatarName : Record<PlayerAvatar, string> = {"BEAR" : bear, "BIRD" : bird, "CAT" : cat, "COW" : cow, "CRAB" : crab, "DOG" : dog, "DOLPHIN" : dolphin, "DUCK" : duck, 
    "EAGLE" : eagle, "FOX" : fox, "FROG" : frog, "HAMSTER" : hamster, "HIDDEN" : hidden, "LION" : lion, "MONKEY" : monkey, 
    "MOUSE" : mouse, "OCTOPUS" : octopus, "PANDA" : panda, "PENGUIN" : penguin, "PIG" : pig, "RABBIT" : rabbit, "RACCOON" : raccoon, 
    "SEAL" : seal, "SHARK": shark, "SNAKE" : snake, "SPECTATOR" : spectator, "TIGER" : tiger, "TURTLE" : turtle, "WHALE" : whale, "WOLF" : wolf
}

/**
 * The getAvatar function returns the avatar file path for a given avatar
 * @param avatarName the avatar name to get the avatar file path of
 * @returns the avatar file path
 */
export default function getAvatar(avatarName: PlayerAvatar) {
    return playerAvatarByAvatarName[avatarName];
}
