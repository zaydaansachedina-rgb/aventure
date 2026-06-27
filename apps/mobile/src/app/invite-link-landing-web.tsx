import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  return (
    <Placeholder
      title={"You’re invited"}
      note={"Zaydaan invited you to a crew on Aventure."}
      icon="download"
      cta={"Download Aventure"}
      back={false}
    />
  );
}
