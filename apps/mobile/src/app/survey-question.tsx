import { useRouter } from 'expo-router';
import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  const router = useRouter();
  return (
    <Placeholder
      title={"Question 1 of 10"}
      note={"How do you like to spend a free evening?"}
      icon="list"
      cta={"Next question"}
      onCta={() => router.push("/survey-complete")}
      
    />
  );
}
