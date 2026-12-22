import Markdown from "react-markdown";

export const ArticleBody = ({ body }: { body: string }) => (
  <div className="space-y-4 leading-loose wrap-anywhere [&_h1]:mt-10 [&_h1]:text-3xl [&_h2]:mt-9 [&_h2]:text-2xl [&_h3]:mt-7 [&_h3]:text-xl [&_h1,&_h2,&_h3]:font-semibold [&_p]:whitespace-pre-line [&_ul]:list-disc [&_ol]:list-decimal [&_ul,&_ol]:pl-6 [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:pl-5 [&_blockquote]:text-muted [&_pre]:overflow-x-auto [&_pre]:bg-ink [&_pre]:p-5 [&_pre]:text-sm [&_pre]:text-paper [&_code]:font-mono [&_img]:max-w-full">
    <Markdown skipHtml>{body}</Markdown>
  </div>
);
