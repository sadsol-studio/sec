import { useRef, useState } from "react";
import Markdown from "react-markdown";
import katex from "katex";
import type { LessonBlock, Locale } from "../content/course-schema";
import "katex/dist/katex.min.css";
import { CodeExample } from "./code-example";
import { LinearFit } from "./linear-fit";
import { LearningVisualization } from "./learning-visualization";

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

type YouTubeLecture = Extract<LessonBlock, { type: "youtube-lecture" }>;

function YouTubeLectureBlock({ block, locale }: { block: YouTubeLecture; locale: Locale }) {
  const [loaded, setLoaded] = useState(false);
  const ru = locale === "ru";
  const query=new URLSearchParams({cc_lang_pref:locale});
  if(block.startSeconds!==undefined)query.set("start",String(block.startSeconds));
  const embedUrl=`https://www.youtube-nocookie.com/embed/${block.videoId}?${query.toString()}`;
  const watchUrl=`https://www.youtube.com/watch?v=${block.videoId}${block.startSeconds!==undefined?"&t="+block.startSeconds+"s":""}`;
  const language = block.language === "en" ? (ru ? "Английский" : "English") : (ru ? "Русский" : "Russian");
  return <section id={block.id} className="reader-section youtube-lecture">
    <h2>{block.title[locale]}</h2>
    <p className="lecture-credit">{block.author} · {language}</p>
    <div className="youtube-player">
      {loaded ? <iframe title={block.title[locale]} src={embedUrl} referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        : <div className="lecture-placeholder">
          {block.startSeconds!==undefined&&<p>{ru?"Начало фрагмента":"Start at"} · {Math.floor(block.startSeconds/60)}:{String(block.startSeconds%60).padStart(2,"0")}</p>}
          <button type="button" className="button primary" onClick={() => setLoaded(true)}>{ru ? "Загрузить видео YouTube" : "Load YouTube video"}</button>
        </div>}
    </div>
    <div className="data-actions">
      {loaded && <button type="button" className="text-button" onClick={() => setLoaded(false)}>{ru ? "Закрыть видео" : "Close video"}</button>}
      <a href={watchUrl} target="_blank" rel="noreferrer">{ru ? "Смотреть на YouTube" : "Watch on YouTube"}</a>
      <a href={block.source} target="_blank" rel="noreferrer">{ru ? "Материалы автора" : "Source materials"}</a>
    </div>
  </section>;
}

function LectureLanguageVariants({ variants, locale }: { variants: YouTubeLecture[]; locale: Locale }) {
  const [selection,setSelection]=useState<Locale>(locale);
  const selected=variants.find(variant=>variant.language===selection)??variants[0];
  return <div className="lecture-language-variants">
    <div className="data-actions" role="group" aria-label={locale==="ru"?"Язык видеолекции":"Lecture language"}>
      {variants.map(variant=><button key={variant.language} type="button" aria-pressed={selected.language===variant.language} className={selected.language===variant.language?"button primary":"button secondary"} onClick={()=>setSelection(variant.language)}>{variant.language==="ru"?"Русский":"English"}</button>)}
    </div>
    <YouTubeLectureBlock key={selected.videoId} block={selected} locale={locale}/>
  </div>;
}

function TheoryInline({text}:{text:string}) {
  return <>{text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part,index)=>part.startsWith("**")&&part.endsWith("**")?<strong key={index}>{part.slice(2,-2)}</strong>:part.startsWith("`")&&part.endsWith("`")?<code key={index}>{part.slice(1,-1)}</code>:part)}</>;
}

export function LessonBlocks({ blocks, locale }: { blocks: LessonBlock[]; locale: Locale }) {
  return <>{blocks.map((block,index) => {
    switch (block.type) {
      case "theory":
        return <section id={block.id} key={block.id} className="reader-section"><h2>{block.heading[locale]}</h2>{block.text[locale].split(/\n+/).filter(line=>line.trim()).map((line,index)=>/^#{2,4}\s+/.test(line)?<h3 className="theory-subheading" key={index}>{line.replace(/^#{2,4}\s+/,"")}</h3>:<p className="theory-paragraph" key={index}><TheoryInline text={line}/></p>)}</section>;
      case "markdown":
        return <section id={block.id} key={block.id} className="reader-section lesson-markdown">
          <Markdown skipHtml disallowedElements={["img"]}>{block.text[locale]}</Markdown>
        </section>;
      case "table":
        return <div className="lesson-table" key={block.id} id={block.id}><table><caption>{block.caption[locale]}</caption><thead><tr>{block.headers.map((header, i) => <th key={i} scope="col">{header[locale]}</th>)}</tr></thead><tbody>{block.rows.map((row,i) => <tr key={i}>{row.map((cell,j) => <td key={j}>{cell[locale]}</td>)}</tr>)}</tbody></table></div>;
      case "visualization":
        return <div id={block.id} key={block.id}><LearningVisualization kind={block.kind} lang={locale} /></div>;
      case "linear-fit":
        return <LinearFit block={block} locale={locale} key={block.id} />;
      case "math":
        return <div id={block.id} key={block.id} className="lesson-formula" dangerouslySetInnerHTML={{
          __html: katex.renderToString(block.latex, { displayMode: true, output: "htmlAndMathml", trust: false, throwOnError: false, maxExpand: 200, maxSize: 10 }),
        }} />;
      case "code":
        return <CodeExample id={block.id} code={block.code} locale={locale} runtime={block.runtime} key={block.id}/>;
      case "figure":
        return <figure id={block.id} key={block.id} className="lesson-figure"><img src={block.src} alt={block.alt[locale]} loading="lazy" /><figcaption>{block.caption[locale]}</figcaption></figure>;
      case "link":
        return <p id={block.id} key={block.id} className="source"><a href={block.href}>{block.title[locale]}</a></p>;
      case "youtube-lecture":
        if(block.variantGroup){
          if(blocks.slice(0,index).some(v=>v.type==="youtube-lecture"&&v.variantGroup===block.variantGroup))return null;
          const variants=blocks.filter((v):v is YouTubeLecture=>v.type==="youtube-lecture"&&v.variantGroup===block.variantGroup);
          return <LectureLanguageVariants variants={variants} locale={locale} key={block.variantGroup+":"+locale}/>;
        }
        return <YouTubeLectureBlock block={block} locale={locale} key={block.id} />;
      case "video":
        return <VideoBlock block={block} locale={locale} key={block.id} />;
    }
  })}</>;
}
