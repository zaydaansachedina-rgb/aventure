import { useRouter } from 'expo-router';
import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  const router = useRouter();
  return (
    <Placeholder
      title={"Tell us your vibe"}
      note={"10 quick questions so quests actually fit your crew."}
      icon="help-circle"
      cta={"Start survey"}
      onCta={() => router.push("/survey-question")}
      
    />
  );
}
