import { Platform, Share } from 'react-native';

export async function shareQuote(text: string, author: string) {
  const content = `"${text}"\n— ${author}\n\nvia Famous Quotes app`;
  if (Platform.OS === 'web') {
    // @ts-ignore
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        // @ts-ignore
        await navigator.share({ title: author, text: content });
        return;
      } catch {
        // user cancelled or unsupported
      }
    }
    // Fallback: copy to clipboard
    try {
      // @ts-ignore
      await navigator.clipboard.writeText(content);
      // eslint-disable-next-line no-alert
      alert('Quote copied to clipboard');
    } catch {
      // eslint-disable-next-line no-alert
      alert(content);
    }
  } else {
    try { await Share.share({ message: content }); } catch {}
  }
}
