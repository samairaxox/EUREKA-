// Only the protected application routes can be a post-authentication destination.
export function studyDestination(from) {
  return typeof from === 'string' && /^\/(app|focus|profile)(\?[^#]*)?$/.test(from) ? from : '/app';
}
