import { useRouter } from 'expo-router';
import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  const router = useRouter();
  return (
    <Placeholder
      title={"Drop your photos"}
      note={"Everyone’s shots get saved to this quest."}
      icon="image"
      cta={"Upload photos"}
      onCta={() => router.push("/memory-and-recap")}
      
    />
  );
}
