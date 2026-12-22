import type { TrashChange } from "@/domains/post/article";

const prompts = {
  trash: "휴지통으로 옮길까요? 공개된 글은 사이트에서 내려갑니다.",
  restore: "복원할까요? 이전에 발행한 글은 다시 공개됩니다.",
  purge: "영구 삭제할까요? 공개본과 초안을 다시 복원할 수 없습니다.",
};
const labels = {
  trash: "선택 삭제",
  restore: "선택 복원",
  purge: "영구 삭제",
};

type Props = {
  total: number;
  count: number;
  trash: boolean;
  pending: boolean;
  onSelect: (checked: boolean) => void;
  onApply: (action: TrashChange) => void;
};

export const SelectionBar = ({
  total,
  count,
  trash,
  pending,
  onSelect,
  onApply,
}: Props) => {
  const all = count === total;
  const button = (action: TrashChange) => (
    <button
      type="button"
      disabled={!count || pending}
      className={
        action === "purge"
          ? "py-2 underline underline-offset-4 disabled:opacity-40"
          : "bg-ink px-3 py-2 font-medium text-paper hover:bg-neutral-700 disabled:opacity-40"
      }
      onClick={() => {
        if (window.confirm(`선택한 글 ${count}개를 ${prompts[action]}`))
          onApply(action);
      }}
    >
      {labels[action]}
    </button>
  );
  return (
    <div className="sticky top-0 z-10 flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1 border-b border-rule bg-paper px-3 py-2 text-xs sm:gap-x-5 sm:px-5 sm:text-sm">
      <label className="flex cursor-pointer items-center gap-3 py-2 sm:gap-5">
        <input
          type="checkbox"
          className="size-4 cursor-pointer accent-ink"
          checked={all}
          ref={(box) => {
            if (box) box.indeterminate = count > 0 && !all;
          }}
          onChange={(event) => onSelect(event.target.checked)}
        />
        전체 선택
      </label>
      <output className="mr-auto min-w-16 text-muted">
        {pending ? "처리 중…" : count ? `${count}개 선택됨` : `총 ${total}개`}
      </output>
      <div className="ml-auto flex items-center gap-3 sm:gap-4">
        <button
          type="button"
          disabled={!count || pending}
          onClick={() => onSelect(false)}
          className={`py-2 hover:underline ${count ? "" : "invisible"}`}
        >
          선택 해제
        </button>
        {trash && button("purge")}
        {button(trash ? "restore" : "trash")}
      </div>
    </div>
  );
};
