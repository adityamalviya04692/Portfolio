import type { CSSProperties } from "react";

const books = [
  ["sapiens", "Sapiens", "#ddd6c8", "#8a2b20"],
  ["principles", "Principles", "#292726", "#ece8dc"],
  ["naval", "The Almanack of Naval Ravikant", "#e8e4db", "#292720"],
  ["chasm", "Crossing the Chasm", "#bc4d26", "#fff1d3"],
  ["traction", "Traction", "#55929e", "#f7f0d9"],
];
export default function FreelanceBooks() {
  const stacks = [books.slice(0, 3), books.slice(3)];
  return (
    <div className="studio-volumes">
      {stacks.map(stack => (
        <div className="studio-book-stack" key={stack[0][0]}>
          {stack.map(([slug, title, jacket, ink]) => (
            <div className="studio-volume" key={slug}
              style={{ "--jacket": jacket, "--spine-ink": ink } as CSSProperties}>
              <span className="studio-book-cover" aria-hidden="true">
                <img src={`${import.meta.env.BASE_URL}assets/freelance/${slug}.webp`} alt="" loading="lazy" />
              </span>
              <span className="studio-book-spine">{title}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
