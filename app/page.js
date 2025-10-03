"use client";

import { useState, useEffect, useRef } from "react";

const DICTIONARY_API = "https://api.dictionaryapi.dev/api/v2/entries/en/";
const TURN_SECONDS = 10;

export default function Home() {
  const [players] = useState(["Player 1", "Player 2"]);
  const [currentPlayer, setCurrentPlayer] = useState(0);
  const [wordInput, setWordInput] = useState("");
  const [wordHistory, setWordHistory] = useState([]);
  const [lastChar, setLastChar] = useState("");
  const [scores, setScores] = useState([0, 0]);
  const [secondsLeft, setSecondsLeft] = useState(TURN_SECONDS);
  const [notice, setNotice] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const timerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    resetTimer();
    if (inputRef.current) inputRef.current.focus();
    return () => clearInterval(timerRef.current);
  }, [currentPlayer]);

  useEffect(() => {
    if (secondsLeft <= 0) handleTimeout();
  }, [secondsLeft]);

  const resetTimer = () => {
    clearInterval(timerRef.current);
    setSecondsLeft(TURN_SECONDS);
    timerRef.current = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
  };

  const handleTimeout = () => {
    clearInterval(timerRef.current);
    setNotice(`${players[currentPlayer]} timed out! -1 point.`);
    updateScore(currentPlayer, -1);
    addHistory("", false, "timeout");
    setTimeout(() => {
      setNotice("");
      switchTurn();
    }, 1200);
  };

  const updateScore = (playerIdx, delta) => {
    setScores((prev) => {
      const next = [...prev];
      next[playerIdx] += delta;
      return next;
    });
  };

  const addHistory = (word, valid, reason = "") => {
    const entry = {
      word,
      by: players[currentPlayer],
      valid,
      reason,
    };
    setWordHistory((h) => [entry, ...h]);
  };

  const structureValid = (word) => {
    if (!word || word.length < 4) return { ok: false, reason: "minlen" };
    const normalized = word.toLowerCase();
    if (wordHistory.some((e) => e.word.toLowerCase() === normalized))
      return { ok: false, reason: "duplicate" };
    if (lastChar && normalized[0] !== lastChar.toLowerCase())
      return { ok: false, reason: "startchar" };
    return { ok: true };
  };

  const validateMeaning = async (word) => {
    try {
      const res = await fetch(DICTIONARY_API + encodeURIComponent(word));
      if (!res.ok) return { ok: false, reason: "notfound" };
      const data = await res.json();
      return Array.isArray(data) && data.length > 0
        ? { ok: true }
        : { ok: false, reason: "notfound" };
    } catch {
      return { ok: false, reason: "apierror" };
    }
  };

  const submitWord = async (e) => {
    e.preventDefault();
    const candidate = wordInput.trim();
    if (!candidate) return;
    setIsChecking(true);

    const struct = structureValid(candidate);
    if (!struct.ok) {
      setIsChecking(false);
      setNotice("Invalid word.");
      addHistory(candidate, false, struct.reason);
      updateScore(currentPlayer, -1);
      setTimeout(() => {
        setNotice("");
        switchTurn();
      }, 1200);
      return;
    }

    setNotice(" Checking word...");
    const meaning = await validateMeaning(candidate);
    setIsChecking(false);

    if (!meaning.ok) {
      setNotice(" Not a valid word. -1 point.");
      addHistory(candidate, false, meaning.reason);
      updateScore(currentPlayer, -1);
      setTimeout(() => {
        setNotice("");
        switchTurn();
      }, 1400);
      return;
    }

    setNotice(" Good word! +1 point.");
    addHistory(candidate, true, "ok");
    updateScore(currentPlayer, +1);
    setLastChar(candidate.slice(-1));
    setWordInput("");
    setTimeout(() => {
      setNotice("");
      switchTurn();
    }, 900);
  };

  const switchTurn = () => {
    clearInterval(timerRef.current);
    setCurrentPlayer((p) => 1 - p);
  };

  const resetGame = () => {
    clearInterval(timerRef.current);
    setWordHistory([]);
    setLastChar("");
    setScores([0, 0]);
    setCurrentPlayer(0);
    setWordInput("");
    setNotice("");
    setSecondsLeft(TURN_SECONDS);
    resetTimer();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 to-indigo-100 flex flex-col items-center py-10 px-4">
      <h1 className="text-4xl font-extrabold text-blue-500 mb-6">
        Shiritori Game
      </h1>

      {/* Player Cards */}
      <div className="flex gap-6 mb-6">
        {players.map((p, idx) => (
          <div
            key={p}
            className={`p-5 rounded-2xl shadow-lg w-44 text-center transition ${
              currentPlayer === idx
                ? "border-2 border-indigo-500 bg-indigo-50"
                : "border bg-white"
            }`}
          >
            <h2 className="font-bold text-blue-500">{p}</h2>
            <p className="text-lg font-medium text-slate-700">
              Score: {scores[idx]}
            </p>
            {currentPlayer === idx && (
              <p className="text-red-500 font-semibold mt-1">
                Time: {secondsLeft}s
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Input Form */}
      <form
        onSubmit={submitWord}
        className="flex gap-3 items-center mb-4 w-full max-w-md"
      >
        <input
          ref={inputRef}
          type="text"
          className="flex-1 px-4 py-2 border text-blue-500 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          value={wordInput}
          onChange={(e) => setWordInput(e.target.value)}
          placeholder={
            lastChar
              ? `Word starting with '${lastChar}'`
              : "Enter an English word"
          }
          disabled={isChecking}
        />
        <button
          type="submit"
          disabled={isChecking}
          className="bg-indigo-600 text-white px-5 py-2 rounded-xl hover:bg-blue-500 transition"
        >
          Play
        </button>
        <button
          type="button"
          onClick={() => setWordInput("")}
          className="bg-slate-300 text-slate-800 px-4 py-2 rounded-xl hover:bg-slate-400 transition"
        >
          Clear
        </button>
      </form>

      {notice && (
        <p className="mb-4 text-center text-base font-medium text-blue-500">
          {notice}
        </p>
      )}

      <button
        onClick={resetGame}
        className="bg-red-500 text-white px-6 py-2 rounded-xl mb-6 hover:bg-red-600 transition"
      >
        Reset Game
      </button>

      {/* Word History */}
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-md p-5">
        <h3 className="font-semibold text-lg text-slate-700 mb-3">
          Word History
        </h3>
        <ul className="space-y-2 max-h-64 overflow-y-auto">
          {wordHistory.map((h, i) => (
            <li
              key={i}
              className={`p-3 rounded-xl flex justify-between ${
                h.valid ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
              }`}
            >
              <span className="font-bold">{h.word || "—"}</span>
              <span className="text-sm">
                {h.by} {h.valid ? " (+1)" : " (-1)"}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
