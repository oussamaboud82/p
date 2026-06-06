interface Person {
  id: string
  firstName: string
  lastName: string
  birthDate: string
  address: string
  phone: string
  email: string
  createdAt: string
  updatedAt: string
  documents: Document[]
}

interface Document {
  id: string
  name: string
  type: 'id_card' | 'passport' | 'license' | 'other'
  filePath: string
  uploadedAt: string
}

export type ServiceCategory = 'charging' | 'design' | 'documents' | 'flexy' | 'maintenance' | 'other'
export type ProductCategory = 'it' | 'beverages' | 'sweets' | 'frozen' | 'stationery' | 'other_product'

export interface Item {
  id: string
  name: string
  type: 'product' | 'service'
  category?: ServiceCategory       // for services
  productCategory?: ProductCategory // for products
  purchasePrice: number
  sellingPrice: number
  stockQuantity: number
  createdAt: string
  image?: string
}

export interface SaleItem {
  itemId: string
  quantity: number
  unitPrice: number
  subtotal: number
  name: string
  type: 'product' | 'service'
}

export interface Sale {
  id: string
  items: SaleItem[]
  totalPrice: number
  totalProfit: number
  saleDate: string
  customerId?: string // Optional link to a Person
}

interface Website {
  id: string
  name: string
  url: string
  username?: string
  password?: string
  createdAt: string
}

class LocalDatabase {
  private persons: Person[] = []
  private websites: Website[] = []
  private items: Item[] = []
  private sales: Sale[] = []

  constructor() {
    this.loadFromLocalStorage()
  }

  private loadFromLocalStorage(): void {
    try {
      const personsData = localStorage.getItem('cafe_manager_persons')
      const websitesData = localStorage.getItem('cafe_manager_websites')

      if (personsData) {
        this.persons = JSON.parse(personsData)
      }

      if (websitesData) {
        this.websites = JSON.parse(websitesData)
      }

      const itemsData = localStorage.getItem('cafe_manager_items')
      if (itemsData) {
        this.items = JSON.parse(itemsData)
      }

      const salesData = localStorage.getItem('cafe_manager_sales')
      if (salesData) {
        this.sales = JSON.parse(salesData)
      }
    } catch (error) {
      console.error('Error loading from localStorage:', error)
    }
  }

  private saveToLocalStorage(): void {
    try {
      localStorage.setItem('cafe_manager_persons', JSON.stringify(this.persons))
      localStorage.setItem('cafe_manager_websites', JSON.stringify(this.websites))
      localStorage.setItem('cafe_manager_items', JSON.stringify(this.items))
      localStorage.setItem('cafe_manager_sales', JSON.stringify(this.sales))
    } catch (error) {
      console.error('Error saving to localStorage:', error)
    }
  }

  // Person Management
  async getPersons(): Promise<Person[]> {
    return this.persons
  }

  async addPerson(person: Omit<Person, 'id' | 'createdAt' | 'updatedAt'>): Promise<Person> {
    const newPerson: Person = {
      ...person,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      documents: []
    }

    this.persons.push(newPerson)
    this.saveToLocalStorage()

    return newPerson
  }

  async updatePerson(id: string, updates: Partial<Person>): Promise<Person | null> {
    const index = this.persons.findIndex((p) => p.id === id)

    if (index === -1) return null

    this.persons[index] = {
      ...this.persons[index],
      ...updates,
      updatedAt: new Date().toISOString()
    }

    this.saveToLocalStorage()
    return this.persons[index]
  }

  async deletePerson(id: string): Promise<boolean> {
    const filtered = this.persons.filter((p) => p.id !== id)

    if (filtered.length === this.persons.length) return false

    this.persons = filtered
    this.saveToLocalStorage()

    return true
  }

  async searchPersons(query: string): Promise<Person[]> {
    const lowerQuery = query.toLowerCase()

    return this.persons.filter(
      (person) =>
        person.firstName.toLowerCase().includes(lowerQuery) ||
        person.lastName.toLowerCase().includes(lowerQuery) ||
        person.phone.includes(lowerQuery) ||
        person.email.toLowerCase().includes(lowerQuery)
    )
  }

  // Document Management
  async addDocument(
    personId: string,
    document: Omit<Document, 'id' | 'uploadedAt'>
  ): Promise<Document> {
    const personIndex = this.persons.findIndex((p) => p.id === personId)

    if (personIndex === -1) throw new Error('Person not found')

    const newDocument: Document = {
      ...document,
      id: Date.now().toString(),
      uploadedAt: new Date().toISOString()
    }

    this.persons[personIndex].documents.push(newDocument)
    this.saveToLocalStorage()

    return newDocument
  }

  async deleteDocument(personId: string, documentId: string): Promise<boolean> {
    const personIndex = this.persons.findIndex((p) => p.id === personId)

    if (personIndex === -1) return false

    const originalLength = this.persons[personIndex].documents.length
    this.persons[personIndex].documents = this.persons[personIndex].documents.filter(
      (d) => d.id !== documentId
    )

    if (this.persons[personIndex].documents.length === originalLength) return false

    this.saveToLocalStorage()
    return true
  }

  // Website Management
  async getWebsites(): Promise<Website[]> {
    return this.websites
  }

  async addWebsite(website: Omit<Website, 'id' | 'createdAt'>): Promise<Website> {
    const newWebsite: Website = {
      ...website,
      id: Date.now().toString(),
      createdAt: new Date().toISOString()
    }

    this.websites.push(newWebsite)
    this.saveToLocalStorage()

    return newWebsite
  }

  async updateWebsite(id: string, updates: Partial<Website>): Promise<Website | null> {
    const index = this.websites.findIndex((w) => w.id === id)

    if (index === -1) return null

    this.websites[index] = { ...this.websites[index], ...updates }
    this.saveToLocalStorage()

    return this.websites[index]
  }

  async deleteWebsite(id: string): Promise<boolean> {
    const filtered = this.websites.filter((w) => w.id !== id)

    if (filtered.length === this.websites.length) return false

    this.websites = filtered
    this.saveToLocalStorage()

    return true
  }

  // --- Products & Services Management ---
  async getItems(): Promise<Item[]> {
    return this.items
  }

  async addItem(item: Omit<Item, 'id' | 'createdAt'>): Promise<Item> {
    const newItem: Item = {
      ...item,
      id: Date.now().toString(),
      createdAt: new Date().toISOString()
    }

    this.items.push(newItem)
    this.saveToLocalStorage()
    return newItem
  }

  async updateItem(id: string, updates: Partial<Item>): Promise<Item | null> {
    const index = this.items.findIndex((i) => i.id === id)
    if (index === -1) return null

    this.items[index] = { ...this.items[index], ...updates }
    this.saveToLocalStorage()
    return this.items[index]
  }

  async deleteItem(id: string): Promise<boolean> {
    const originalLength = this.items.length
    this.items = this.items.filter((i) => i.id !== id)
    if (this.items.length === originalLength) return false

    this.saveToLocalStorage()
    return true
  }

  // --- Sales Management ---
  async getSales(): Promise<Sale[]> {
    return this.sales
  }

  async addSale(saleData: { items: SaleItem[]; customerId?: string }): Promise<Sale> {
    let totalPrice = 0
    let totalProfit = 0

    // Process each item to update stock and calculate totals
    for (const saleItem of saleData.items) {
      const dbItemIndex = this.items.findIndex(i => i.id === saleItem.itemId)
      if (dbItemIndex !== -1) {
        const dbItem = this.items[dbItemIndex]
        
        // Decrease stock if it's a product
        if (dbItem.type === 'product') {
          dbItem.stockQuantity -= saleItem.quantity
        }
        
        const subtotal = saleItem.quantity * saleItem.unitPrice
        const cost = saleItem.quantity * (dbItem.purchasePrice || 0)
        
        totalPrice += subtotal
        totalProfit += (subtotal - cost)
      } else {
        // If item was deleted but sold in this session? Use passed unit price
        totalPrice += saleItem.quantity * saleItem.unitPrice
        totalProfit += saleItem.quantity * saleItem.unitPrice
      }
    }

    const newSale: Sale = {
      id: Date.now().toString(),
      items: saleData.items,
      totalPrice,
      totalProfit,
      saleDate: new Date().toISOString(),
      customerId: saleData.customerId
    }

    this.sales.push(newSale)
    this.saveToLocalStorage()

    return newSale
  }

  async deleteSale(id: string): Promise<boolean> {
    const originalLength = this.sales.length
    this.sales = this.sales.filter((s) => s.id !== id)
    if (this.sales.length === originalLength) return false
    this.saveToLocalStorage()
    return true
  }
}

export const database = new LocalDatabase()
