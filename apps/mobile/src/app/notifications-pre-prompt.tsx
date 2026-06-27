import { useRouter } from 'expo-router';
import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  const router = useRouter();
  return (
    <Placeholder
      title={"Stay in the loop"}
      note={"Notifications power the waiting room — without them, quests can’t complete."}
      icon="bell"
      cta={"Turn on notifications"}
      onCta={() => router.push("/privacy-confirmation")}
      
    />
  );
}
