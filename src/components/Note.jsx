// A short coloured message. kind: 'good', 'hint', or nothing for a plain one.
export default function Note({ kind = '', children, ...rest }) {
  return <p className={`note ${kind}`} {...rest}>{children}</p>;
}
