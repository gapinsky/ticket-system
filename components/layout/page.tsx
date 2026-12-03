import { PageHeader } from "@/components/layout/page-header"

// What every panel page is made of: the top bar and the content under it.
// The bottom padding on a phone keeps the content clear of the tab bar.
export function Page({
  title,
  shortTitle,
  backHref,
  actions,
  children,
}: {
  title: string
  shortTitle?: string
  backHref?: string
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <>
      <PageHeader title={title} shortTitle={shortTitle} backHref={backHref} actions={actions} />
      <main className="flex flex-1 flex-col gap-4 p-4 pb-24 md:gap-5 md:p-6 md:pb-6">
        {children}
      </main>
    </>
  )
}
