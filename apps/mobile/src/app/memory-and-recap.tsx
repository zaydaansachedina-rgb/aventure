import { useRouter } from 'expo-router';
import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  const router = useRouter();
  return (
    <Placeholder
      title={"Tonight’s recap"}
      note={"Photos, a caption, and how everyone rated it."}
      icon="heart"
      cta={"Save memory"}
      onCta={() => router.push("/shareable-quest-card")}
      
    />
  );
}
