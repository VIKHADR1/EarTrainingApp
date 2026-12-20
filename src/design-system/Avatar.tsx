export default function Avatar({ name, avatar }: { name: string; avatar?: string }) {
  return (
    <span className="portrait">
      {avatar ? (
        <img src={"data:image/jpeg;base64," + avatar} alt="" />
      ) : (
        Array.from(name.trim())[0]
      )}
    </span>
  );
}
