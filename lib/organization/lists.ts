// The two dictionaries of the "Firma" screen. The key is also the address segment in the API.
export const companyLists = ["positions", "departments"] as const

export type CompanyList = (typeof companyLists)[number]

export type CompanyEntry = { id: string; name: string; people: number }

// Polish wording of each list (the nouns differ in gender).
export const companyListText: Record<
  CompanyList,
  {
    title: string
    field: string
    placeholder: string
    addLabel: string
    deleteQuestion: string
    deleteLabel: string
    assignedTo: string
    unused: string
  }
> = {
  positions: {
    title: "Stanowiska pracy",
    field: "Stanowisko pracy",
    placeholder: "Nazwa nowego stanowiska",
    addLabel: "Dodaj stanowisko",
    deleteQuestion: "Usunąć stanowisko",
    deleteLabel: "Usuń stanowisko",
    assignedTo: "Do tego stanowiska",
    unused: "To stanowisko nie jest przypisane do żadnego konta.",
  },
  departments: {
    title: "Działy",
    field: "Dział",
    placeholder: "Nazwa nowego działu",
    addLabel: "Dodaj dział",
    deleteQuestion: "Usunąć dział",
    deleteLabel: "Usuń dział",
    assignedTo: "Do tego działu",
    unused: "Ten dział nie jest przypisany do żadnego konta.",
  },
}
