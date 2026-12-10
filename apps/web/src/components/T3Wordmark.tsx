import appIconUrl from "../../../../assets/prod/t3-black-web-apple-touch-180.png";

export function T3Wordmark(props: {
  readonly className?: string;
  readonly "aria-label"?: string;
  readonly "aria-hidden"?: boolean;
}) {
  return (
    <img
      src={appIconUrl}
      alt={props["aria-label"] ?? ""}
      aria-hidden={props["aria-hidden"]}
      className={props.className}
      draggable={false}
    />
  );
}
