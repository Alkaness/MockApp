export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { loadData } = await import('@/server/data-loader');
    loadData();
  }
}
