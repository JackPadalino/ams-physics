// Shows a lesson's words, which are written as HTML in content/ (a teacher's own words are made safe first: see
// withEdits in lib/versions.js). Never give it anything typed by a student.
export default function Html({ as: Tag = 'span', html, ...rest }) {
  return <Tag {...rest} dangerouslySetInnerHTML={{ __html: html ?? '' }} />;
}
