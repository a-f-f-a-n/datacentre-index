import { Pause, Play } from "lucide-react";

type TimelineFooterProps = {
  playing: boolean;
  year: number;
  end: number;
  speed: number;
  actual: boolean;
  date: string;
  today: string;
  onTogglePlay: () => void;
  onJump: (year: number) => void;
  onPause: () => void;
  onSpeed: (speed: number) => void;
  onActual: (actual: boolean) => void;
  onDate: (date: string) => void;
};

export function TimelineFooter({
  playing,
  year,
  end,
  speed,
  actual,
  date,
  today,
  onTogglePlay,
  onJump,
  onPause,
  onSpeed,
  onActual,
  onDate,
}: TimelineFooterProps) {
  return (
    <footer>
      <button aria-label={playing ? "Pause" : "Play"} onClick={onTogglePlay}>
        {playing ? <Pause /> : <Play />}
      </button>
      <div className="years">
        <input
          aria-label="Knowledge year"
          type="range"
          min="2005"
          max={end}
          value={year}
          onChange={(e) => {
            onPause();
            onJump(+e.target.value);
          }}
        />
        <div>
          {[2005, 2010, 2015, 2020, end].map((y) => (
            <button
              key={y}
              onClick={() => {
                onPause();
                onJump(y);
              }}
            >
              {y}
            </button>
          ))}
        </div>
      </div>{" "}
      <select
        aria-label="Playback speed"
        value={speed}
        onChange={(e) => onSpeed(+e.target.value)}
      >
        <option value="2400">0.5×</option>
        <option value="1200">1×</option>
        <option value="600">2×</option>
      </select>
      <select
        aria-label="Status clock"
        value={String(actual)}
        onChange={(e) => onActual(e.target.value === "true")}
      >
        <option value="false">Known by</option>
        <option value="true">Event date first</option>
      </select>
      <input
        aria-label="Catalogue date"
        type="date"
        max={today}
        value={date}
        onChange={(e) => {
          onPause();
          onDate(e.target.value || today);
        }}
      />
    </footer>
  );
}
