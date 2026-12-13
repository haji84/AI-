export function developmentReason(code: string): string {
  switch (code) {
    case 'real_builder_capability_unavailable':
      return 'コード生成を実行できる端末がありません';
    case 'verification_wait':
      return '独立検証の証拠待ち';
    case 'WAITING_FOR_RESOURCE':
      return '端末の空き資源を待っています';
    default:
      return code;
  }
}
