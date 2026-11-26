import { KidCompanion, type KidMood } from "@/components/kid-companion";

type QuestionBubbleProps = {
  question: string;
  mood?: KidMood;
};

export const QuestionBubble = ({
  question,
  mood = "thinking",
}: QuestionBubbleProps) => {
  return (
    <div className="mb-6 flex items-center gap-x-3 sm:gap-x-4">
      <KidCompanion
        mood={mood}
        pose="book"
        className="size-[72px] shrink-0 lg:size-[88px]"
      />

      <div
        data-testid="hook"
        className="relative rounded-2xl border-2 border-swan bg-card px-4 py-3 text-base font-semibold text-eel lg:text-lg"
      >
        {question}

        <div
          className="absolute -left-3 top-1/2 h-0 w-0 -translate-y-1/2 rotate-90 transform border-x-8 border-t-8 border-x-transparent border-t-swan"
          aria-hidden
        />
      </div>
    </div>
  );
};
