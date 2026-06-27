import { useRouter } from 'expo-router';
import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  const router = useRouter();
  return (
    <Placeholder
      title={"Invite your crew"}
      note={"Share code A7K2Q9 or send the link to your friends."}
      icon="share-2"
      cta={"Done"}
      onCta={() => router.replace("/")}
      
    />
  );
}
