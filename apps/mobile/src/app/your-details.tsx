import { useRouter } from 'expo-router';
import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  const router = useRouter();
  return (
    <Placeholder
      title={"A couple of basics"}
      note={"Just your first name and age — nothing else."}
      icon="user"
      cta={"Continue"}
      onCta={() => router.push("/notifications-pre-prompt")}
      
    />
  );
}
