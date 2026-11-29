/** The ready WhatsApp message a family member sends an elder they have invited. One wording, used
 *  right after the invite is saved and on the dashboard reminder. */
export function inviteMessage(elderName: string): string {
  return `Namaste ${elderName}. I have invited you on EC so I can help look after your medicines and be there in an emergency. Please open https://eccare.in, sign in, and tap Accept on the home screen.`;
}
