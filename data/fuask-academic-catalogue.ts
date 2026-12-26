export type FacultyOption = {
  id: string
  name: string
  departments: DepartmentOption[]
}

export type DepartmentOption = {
  name: string
  matricFacultyCode?: string
  matricDepartmentCode?: string
  directEntryFormatConfirmed?: boolean
}

export const FUASK_FACULTIES: FacultyOption[] = [
  {
    id: 'computing',
    name: 'Faculty of Computing',
    departments: [
      { name: 'Artificial Intelligence' },
      { name: 'Computer Science', matricFacultyCode: 'CPC', matricDepartmentCode: 'CSC' },
      { name: 'Cyber Security', matricFacultyCode: 'CPC', matricDepartmentCode: 'CSE', directEntryFormatConfirmed: true },
      { name: 'Information Technology', matricFacultyCode: 'CPC', matricDepartmentCode: 'IT' },
      { name: 'Software Engineering', matricFacultyCode: 'CPC', matricDepartmentCode: 'SE' },
    ],
  },
  {
    id: 'sciences',
    name: 'Faculty of Sciences',
    departments: [
      { name: 'Biotechnology', matricFacultyCode: 'SCI', matricDepartmentCode: 'BIOT' },
      { name: 'Industrial Chemistry', matricFacultyCode: 'SCI', matricDepartmentCode: 'ICH' },
      { name: 'Microbiology', matricFacultyCode: 'SCI', matricDepartmentCode: 'MIC' },
      { name: 'Nuclear Science' },
    ],
  },
  {
    id: 'environmental-science',
    name: 'Faculty of Environmental Science',
    departments: [
      { name: 'Entrepreneurship' },
      { name: 'Environmental Resource Management', matricFacultyCode: 'ERM', matricDepartmentCode: 'ERM' },
      { name: 'Procurement Management' },
      { name: 'Quantity Surveying', matricFacultyCode: 'ERM', matricDepartmentCode: 'QS' },
      { name: 'Supply Chain Management' },
    ],
  },
  {
    id: 'agriculture',
    name: 'Faculty of Agriculture',
    departments: [
      { name: 'Animal Science' },
      { name: 'Crop Science' },
      { name: 'Fisheries and Aquaculture' },
    ],
  },
  {
    id: 'architecture',
    name: 'Faculty of Architecture',
    departments: [
      { name: 'Architecture', matricFacultyCode: 'ARCH', matricDepartmentCode: 'ARCH' },
      { name: 'Furniture Design' },
      { name: 'Landscape Architecture' },
    ],
  },
  {
    id: 'medicine',
    name: 'College of Medicine',
    departments: [
      { name: 'Anatomy', matricFacultyCode: 'MED', matricDepartmentCode: 'ANA' },
      { name: 'Medicine and Surgery', matricFacultyCode: 'MED', matricDepartmentCode: 'MBBS' },
      { name: 'Physiology', matricFacultyCode: 'MED', matricDepartmentCode: 'PHY' },
    ],
  },
  {
    id: 'allied-health',
    name: 'Faculty of Allied Health Sciences',
    departments: [
      { name: 'Community Health Science', matricFacultyCode: 'AHS', matricDepartmentCode: 'CHS' },
      { name: 'Doctor of Physiotherapy', matricFacultyCode: 'AHS', matricDepartmentCode: 'DT' },
      { name: 'Health Information Management', matricFacultyCode: 'AHS', matricDepartmentCode: 'HIM' },
      { name: 'Medical Laboratory Science', matricFacultyCode: 'AHS', matricDepartmentCode: 'BMLS' },
      { name: 'Nursing Science', matricFacultyCode: 'AHS', matricDepartmentCode: 'NS' },
      { name: 'Radiography', matricFacultyCode: 'AHS', matricDepartmentCode: 'RAD' },
    ],
  },
  {
    id: 'pharmaceutical-science',
    name: 'Faculty of Pharmaceutical Science',
    departments: [
      { name: 'Doctor of Pharmacy', matricFacultyCode: 'PHAR', matricDepartmentCode: 'PHAR' },
    ],
  },
]
