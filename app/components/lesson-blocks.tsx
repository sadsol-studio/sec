import { useRef } from "react";
import Markdown from "react-markdown";
import katex from "katex";
import type { LessonBlock, Locale } from "../content/course-schema";
import "katex/dist/katex.min.css";

type Video = Extract<LessonBlock, { type: "video" }>;

function VideoBlock({ block, locale }: { block: Video; locale: Locale }) {
  const video = useRef<HTMLVideoElement>(null);
  return <figure className="lesson-video">
    <figcaption>{block.caption[locale]}</figcaption>
    <video controls preload="metadata" src={block.src} ref={video}>
      <track src={block.subtitles.en} kind="captions" srcLang="en" label="English" default={locale === "en"} />
      <track src={block.subtitles.ru} kind="captions" srcLang="ru" label="Русский" default={locale === "ru"} />
    </video>
    <details>
      <summary>{locale === "ru" ? "Транскрипт" : "Transcript"}</summary>
      <ul>{block.transcript.map(({ time, text }, index) => <li key={index}><button type="button" className="text-button" onClick={() => {
        if (video.current) video.current.currentTime = time;
      }}>{Math.floor(time / 60)}:{String(Math.floor(time % 60)).padStart(2, "0")} {text[locale]}</button></li>)}</ul>
    </details>
  </figure>;
}

export function LessonBlocks({ blocks, locale }: { blocks: LessonBlock[]; locale: Locale }) {
  return <>{blocks.map((block) => {
    switch (block.type) {
      case "theory":
        return <section id={block.id} key={block.id} className="reader-section"><h2>{block.heading[locale]}</h2><p>{block.text[locale]}</p></section>;
      case "markdown":
        return <section id={block.id} key={block.id} className="reader-section lesson-markdown">
          <Markdown skipHtml disallowedElements={["img"]}>{block.text[locale]}</Markdown>
        </section>;
      case "math":
        return <div id={block.id} key={block.id} className="lesson-formula" dangerouslySetInnerHTML={{
          __html: katex.renderToString(block.latex, { displayMode: true, output: "htmlAndMathml", trust: false, throwOnError: false, maxExpand: 200, maxSize: 10 }),
        }} />;
      case "code":
        return <pre id={block.id} key={block.id}><code>{block.code}</code></pre>;
      case "figure":
        return <figure id={block.id} key={block.id} className="lesson-figure"><img src={block.src} alt={block.alt[locale]} loading="lazy" /><figcaption>{block.caption[locale]}</figcaption></figure>;
      case "link":
        return <p id={block.id} key={block.id} className="source"><a href={block.href}>{block.title[locale]}</a></p>;
      case "video":
        return <VideoBlock block={block} locale={locale} key={block.id} />;
    }
  })}</>;
}
