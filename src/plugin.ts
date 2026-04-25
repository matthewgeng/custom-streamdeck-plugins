import streamDeck from "@elgato/streamdeck";
import { AbletonRecord } from "./actions/ableton-record";
import { FocusApp } from "./actions/focus-app";

streamDeck.logger.setLevel("trace");
streamDeck.actions.registerAction(new AbletonRecord());
streamDeck.actions.registerAction(new FocusApp());
streamDeck.connect();
