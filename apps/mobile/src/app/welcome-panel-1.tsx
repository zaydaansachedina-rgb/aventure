import { useRouter } from 'expo-router';
import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  const router = useRouter();
  return (
    <Placeholder
      title={"Plans die in the group chat"}
      note={"Aventure ends the “where do you wanna go?” loop for good."}
      icon="message-circle"
      cta={"Next"}
      onCta={() => router.push("/welcome-panel-2")}
      back={false}
    />
  );
}
