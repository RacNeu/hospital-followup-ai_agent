// The discharge plan in plain words. Fixed text in three languages, the same for nurse and patient.
export const PLAN = {
  en: [
    ["Weigh every morning", "After the toilet, before breakfast, in similar clothes."],
    ["Tell us about weight gain", "1 kg more in a day, or 2 kg more since you came home."],
    ["Go easy on salt", "Leave the salt shaker off the table and avoid canned soups."],
    ["Follow your fluid advice", "Drink the amount your nurse told you."],
    ["Call 911", "Chest pain, fainting, or hard to breathe while resting."],
  ],
  es: [
    ["Pésese cada mañana", "Después de ir al baño, antes del desayuno, con ropa parecida."],
    ["Avísenos si sube de peso", "1 kg más en un día, o 2 kg más desde que volvió a casa."],
    ["Poca sal", "No ponga el salero en la mesa y evite las sopas enlatadas."],
    ["Siga el consejo sobre líquidos", "Beba la cantidad que le indicó su enfermera."],
    ["Llame al 911", "Dolor en el pecho, desmayo, o dificultad para respirar en reposo."],
  ],
  tl: [
    ["Magtimbang tuwing umaga", "Pagkatapos mag-banyo, bago mag-almusal, na pareho ang suot."],
    ["Sabihin kung bumigat kayo", "1 kg na dagdag sa isang araw, o 2 kg mula nang umuwi kayo."],
    ["Bawasan ang alat", "Huwag ilagay ang asin sa mesa at iwasan ang de-latang sabaw."],
    ["Sundin ang payo sa tubig", "Uminom lang ng dami na sinabi ng inyong nars."],
    ["Tumawag sa 911", "Masakit ang dibdib, hinimatay, o hirap huminga kahit nagpapahinga."],
  ],
} as const;
