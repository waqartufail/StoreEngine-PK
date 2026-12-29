import React from "react";
import RichTextEditor, {RichContent,isRichText} from "./RichTextEditor";
import { descriptionBlocks, inlineParts } from "./descriptionBlocks";


function formatted(value) {
  const parts=String(value||"").split(/(\!?\[[^\]\n]*\]\(https:\/\/[^\s)]+\))/g);if(parts.length>1)return parts.map((part,i)=>{const m=part.match(/^(\!?)\[([^\]]*)\]\((https:\/\/[^\s)]+)\)$/);if(!m)return <React.Fragment key={i}>{formatted(part)}</React.Fragment>;return m[1]?<img key={i} className="bzPolicyImage" src={m[3]} alt={m[2]} loading="lazy" referrerPolicy="no-referrer"/>:<a key={i} href={m[3]} target="_blank" rel="noopener noreferrer">{m[2]||m[3]}</a>;});
  return inlineParts(value).map(({type,text}, i) => type === "strong" ? <strong key={i}>{text}</strong> : type === "em" ? <em key={i}>{text}</em> : text);
}
export function Description({ text }) {
  if(isRichText(text))return <RichContent value={text}/>;
  return (
    <div className="formattedDetails">
      {descriptionBlocks(text).map((block) => {
        const Tag = block.type,
          key = block.start;
        if (Tag === "table")
          return (
            <div className="detailTableScroll" key={key} tabIndex={0}>
              <table>
                <thead>
                  <tr>
                    {block.rows[0].map((v, i) => (
                      <th key={i} scope="col">
                        {formatted(v)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.slice(1).map((row, i) => (
                    <tr key={i}>
                      {row.map((v, j) => (
                        <td key={j}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        if (Tag === "ol" || Tag === "ul")
          return (
            <Tag key={key} start={Tag === "ol" ? block.first : undefined}>
              {block.items.map((v, i) => (
                <li key={i}>{formatted(v)}</li>
              ))}
            </Tag>
          );
        return (
          <Tag
            key={key}
            className={Tag === "p" ? "longDescription" : undefined}
          >
            {formatted(block.content)}
          </Tag>
        );
      })}
    </div>
  );
}

export function DescriptionEditor(props){return <RichTextEditor {...props} legacy={<Description text={props.value}/>}/>;}
