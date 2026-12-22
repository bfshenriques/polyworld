// Cidades e outros lugares do mundo fora da Europa, e os nomes dos mares e lagos.
import { EUROPE_PLACES, SEAS } from "./europe";

export type Place = [name: string, lat: number, lon: number];

const COUNTRIES: Record<string, Place[]> = {
  Portugal: [["Funchal, Madeira", 32.75, -16.95]],
  Espanha: [["Las Palmas, Canárias", 28.0, -15.5], ["Tenerife, Canárias", 28.3, -16.6]],
  // América do Norte
  EUA: [["Nova Iorque", 40.75, -73.9], ["Los Angeles", 34.05, -118.2], ["Chicago", 41.85, -87.75], ["Miami", 25.8, -80.3], ["São Francisco", 37.7, -122.4],
    ["Washington", 38.9, -77.04], ["Boston", 42.35, -71.1], ["Seattle", 47.6, -122.2], ["Denver", 39.74, -104.99], ["Las Vegas", 36.17, -115.14],
    ["Houston", 29.76, -95.37], ["Dallas", 32.78, -96.8], ["Nova Orleães", 30.0, -90.1], ["Atlanta", 33.75, -84.39], ["Detroit", 42.35, -83.15],
    ["Minneapolis", 44.98, -93.27], ["Kansas City", 39.1, -94.58], ["Phoenix", 33.45, -112.07], ["Grand Canyon", 36.1, -112.1], ["Yellowstone", 44.6, -110.5],
    ["Salt Lake City", 40.76, -111.89], ["Portland", 45.52, -122.68], ["Orlando", 28.54, -81.38], ["Memphis", 35.15, -90.05], ["Bismarck", 46.81, -100.78],
    ["Billings", 45.78, -108.5], ["El Paso", 31.76, -106.49], ["Oklahoma City", 35.47, -97.52], ["Charlotte", 35.23, -80.84], ["Pittsburgh", 40.44, -79.99],
    ["Omaha", 41.26, -95.94], ["Boise", 43.62, -116.2], ["Anchorage, Alasca", 61.2, -149.8], ["Fairbanks, Alasca", 64.84, -147.72], ["Nome, Alasca", 64.55, -165.4],
    ["Utqiagvik, Alasca", 71.25, -156.7], ["Juneau, Alasca", 58.35, -134.4], ["Honolulu, Havai", 21.4, -157.95], ["Hilo, Havai", 19.65, -155.2]],
  Canadá: [["Toronto", 43.75, -79.4], ["Montreal", 45.5, -73.57], ["Vancouver", 49.25, -122.95], ["Otava", 45.42, -75.7], ["Quebeque", 46.81, -71.21],
    ["Calgary", 51.05, -114.07], ["Edmonton", 53.55, -113.49], ["Winnipeg", 49.9, -97.14], ["Regina", 50.45, -104.62], ["Halifax", 44.7, -63.65],
    ["Saint John's", 47.55, -52.8], ["Whitehorse", 60.72, -135.06], ["Yellowknife", 62.5, -114.3], ["Churchill", 58.75, -94.1], ["Iqaluit", 63.75, -68.5],
    ["Thunder Bay", 48.45, -89.3], ["Inuvik", 68.36, -133.7], ["Resolute", 74.75, -94.9], ["Goose Bay", 53.3, -60.4], ["Alert", 82.4, -62.4], ["Kuujjuaq", 58.1, -68.4]],
  Gronelândia: [["Nuuk", 64.18, -51.6], ["Ilulissat", 69.22, -51.0], ["Qaanaaq", 77.5, -69.2], ["Tasiilaq", 65.65, -37.7], ["Ittoqqortoormiit", 70.5, -22.1]],
  México: [["Cidade do México", 19.43, -99.13], ["Guadalajara", 20.67, -103.35], ["Monterrei", 25.67, -100.31], ["Cancún", 21.1, -86.95], ["Mérida", 20.97, -89.62],
    ["Tijuana", 32.5, -116.95], ["Acapulco", 16.9, -99.85], ["Oaxaca", 17.07, -96.72], ["Chihuahua", 28.63, -106.09], ["Hermosillo", 29.07, -110.96], ["La Paz", 24.1, -110.3]],
  Guatemala: [["Cidade da Guatemala", 14.63, -90.51]], Belize: [["Cidade do Belize", 17.5, -88.3]], Honduras: [["Tegucigalpa", 14.07, -87.19]],
  "El Salvador": [["São Salvador", 13.7, -89.2]], Nicarágua: [["Manágua", 12.1, -86.25]], "Costa Rica": [["São José", 9.93, -84.09]], Panamá: [["Cidade do Panamá", 9.05, -79.5]],
  Cuba: [["Havana", 23.05, -82.35], ["Santiago de Cuba", 20.05, -75.8]], Jamaica: [["Kingston", 18.05, -76.8]], Haiti: [["Porto Príncipe", 18.55, -72.3]],
  "República Dominicana": [["São Domingos", 18.55, -69.9]], "Porto Rico": [["São João", 18.4, -66.1]], Bahamas: [["Nassau", 25.03, -77.4]],
  "Trindade e Tobago": [["Porto de Espanha", 10.6, -61.4]], Martinica: [["Forte de França", 14.65, -61.0]], Bermudas: [["Hamilton", 32.3, -64.78]],
  // América do Sul
  Brasil: [["São Paulo", -23.55, -46.63], ["Rio de Janeiro", -22.88, -43.3], ["Brasília", -15.79, -47.88], ["Salvador", -12.9, -38.45], ["Fortaleza", -3.8, -38.55],
    ["Recife", -8.05, -34.95], ["Manaus", -3.1, -60.02], ["Belém", -1.45, -48.45], ["Belo Horizonte", -19.92, -43.94], ["Curitiba", -25.43, -49.27], ["Porto Alegre", -30.0, -51.15],
    ["Florianópolis", -27.6, -48.6], ["Cuiabá", -15.6, -56.1], ["Campo Grande", -20.47, -54.62], ["Goiânia", -16.68, -49.26], ["São Luís", -2.6, -44.25], ["Natal", -5.8, -35.25],
    ["Porto Velho", -8.76, -63.9], ["Rio Branco", -9.97, -67.81], ["Boa Vista", 2.82, -60.67], ["Macapá", 0.05, -51.1], ["Palmas", -10.2, -48.33], ["Teresina", -5.09, -42.8],
    ["Santarém", -2.45, -54.72], ["Foz do Iguaçu", -25.55, -54.59], ["Altamira", -3.2, -52.2], ["Tefé", -3.4, -64.7]],
  Argentina: [["Buenos Aires", -34.65, -58.5], ["Córdova", -31.42, -64.18], ["Mendoza", -32.89, -68.83], ["Rosário", -32.95, -60.67], ["Salta", -24.79, -65.41], ["Bariloche", -41.13, -71.31],
    ["Bahía Blanca", -38.7, -62.27], ["Comodoro Rivadavia", -45.9, -67.55], ["Rio Gallegos", -51.63, -69.3], ["Ushuaia", -54.8, -68.25]],
  Chile: [["Santiago do Chile", -33.45, -70.67], ["Valparaíso", -33.05, -71.5], ["Antofagasta", -23.65, -70.35], ["Concepción", -36.83, -73.0], ["Puerto Montt", -41.45, -72.95],
    ["Punta Arenas", -53.15, -70.95], ["Atacama", -22.9, -68.2], ["Coyhaique", -45.57, -72.07], ["Ilha da Páscoa", -27.12, -109.35]],
  Peru: [["Lima", -12.05, -77.0], ["Cusco", -13.52, -71.97], ["Machu Picchu", -13.16, -72.54], ["Arequipa", -16.4, -71.54], ["Iquitos", -3.75, -73.25], ["Trujillo", -8.1, -78.95]],
  Bolívia: [["La Paz", -16.5, -68.15], ["Santa Cruz", -17.8, -63.17], ["Uyuni", -20.46, -66.83]], Paraguai: [["Assunção", -25.28, -57.6], ["Filadélfia", -22.35, -60.03]],
  Uruguai: [["Montevideu", -34.8, -56.2]], Equador: [["Quito", -0.2, -78.5], ["Guaiaquil", -2.17, -79.95], ["Ilhas Galápagos", -0.6, -91.1]],
  Colômbia: [["Bogotá", 4.65, -74.08], ["Medellín", 6.25, -75.56], ["Cali", 3.45, -76.53], ["Cartagena", 10.35, -75.45], ["Leticia", -4.1, -69.95]],
  Venezuela: [["Caracas", 10.45, -66.9], ["Maracaibo", 10.65, -71.7], ["Cidade Bolívar", 8.1, -63.55]], Guiana: [["Georgetown", 6.75, -58.15]], Suriname: [["Paramaribo", 5.8, -55.2]],
  "Guiana Francesa": [["Caiena", 4.85, -52.35]], Malvinas: [["Stanley", -51.7, -57.95]],
  // África
  Marrocos: [["Marraquexe", 31.63, -8.0], ["Casablanca", 33.55, -7.55], ["Agadir", 30.4, -9.5], ["Ouarzazate", 30.92, -6.9]], "Saara Ocidental": [["El Aiune", 27.15, -13.15], ["Dakhla", 23.75, -15.85]],
  Argélia: [["Tamanrasset", 22.79, 5.52], ["Gardaia", 32.49, 3.67], ["Tindouf", 27.67, -8.13], ["In Salah", 27.2, 2.48]], Tunísia: [["Tozeur", 33.92, 8.13]],
  Líbia: [["Trípoli", 32.8, 13.2], ["Bengasi", 32.1, 20.15], ["Sabha", 27.03, 14.43], ["Cufra", 24.2, 23.3]],
  Egito: [["Cairo", 30.05, 31.24], ["Alexandria", 31.15, 29.95], ["Luxor", 25.69, 32.64], ["Assuão", 24.09, 32.9], ["Pirâmides de Gizé", 29.98, 31.05], ["Siwa", 29.2, 25.52]],
  Sudão: [["Cartum", 15.5, 32.56], ["Porto Sudão", 19.6, 37.15], ["Al-Fashir", 13.63, 25.35]], "Sudão do Sul": [["Juba", 4.85, 31.58]], Eritreia: [["Asmara", 15.32, 38.93]],
  Etiópia: [["Adis Abeba", 9.02, 38.75], ["Gondar", 12.6, 37.47]], Djibuti: [["Djibuti", 11.55, 43.1]], Somália: [["Mogadíscio", 2.1, 45.3], ["Hargeisa", 9.56, 44.06]],
  Quénia: [["Nairóbi", -1.29, 36.82], ["Mombaça", -4.0, 39.6]], Uganda: [["Kampala", 0.4, 32.58]], Ruanda: [["Kigali", -1.95, 30.06]], Burundi: [["Gitega", -3.43, 29.93]],
  Tanzânia: [["Dodoma", -6.17, 35.74], ["Dar es Salaam", -6.85, 39.2], ["Kilimanjaro", -3.07, 37.35], ["Serengeti", -2.33, 34.83], ["Zanzibar", -6.15, 39.3]],
  Mauritânia: [["Nuaquechote", 18.1, -15.9], ["Atar", 20.52, -13.05]], Mali: [["Bamaco", 12.64, -8.0], ["Tombuctu", 16.77, -3.0]], Níger: [["Niamei", 13.51, 2.11], ["Agadez", 16.97, 7.99]],
  Chade: [["N'Djamena", 12.13, 15.06], ["Faya", 17.93, 19.1]], Senegal: [["Dacar", 14.75, -17.35]], "Cabo Verde": [["Praia", 14.97, -23.55], ["Mindelo", 16.85, -25.0]],
  "Guiné-Bissau": [["Bissau", 11.9, -15.55]], Guiné: [["Conacri", 9.6, -13.6]], "Serra Leoa": [["Freetown", 8.45, -13.15]], Libéria: [["Monróvia", 6.35, -10.7]],
  "Costa do Marfim": [["Abidjan", 5.4, -4.0], ["Yamoussoukro", 6.82, -5.28]], "Burquina Faso": [["Uagadugu", 12.37, -1.52]], Gana: [["Acra", 5.65, -0.2], ["Kumasi", 6.69, -1.62]],
  Togo: [["Lomé", 6.2, 1.2]], Benim: [["Cotonou", 6.45, 2.4]], Nigéria: [["Lagos", 6.6, 3.4], ["Abuja", 9.06, 7.49], ["Kano", 12.0, 8.52]],
  Camarões: [["Iaundé", 3.87, 11.52], ["Duala", 4.1, 9.75]], "República Centro-Africana": [["Bangui", 4.4, 18.55]], Gabão: [["Libreville", 0.45, 9.5]], Congo: [["Brazzaville", -4.2, 15.25]],
  "São Tomé e Príncipe": [["São Tomé", 0.25, 6.6]], "R. D. Congo": [["Kinshasa", -4.4, 15.35], ["Kisangani", 0.52, 25.2], ["Lubumbashi", -11.66, 27.48], ["Goma", -1.6, 29.15], ["Mbandaka", 0.05, 18.3]],
  Angola: [["Luanda", -8.9, 13.3], ["Huambo", -12.78, 15.74], ["Lubango", -14.92, 13.5], ["Luena", -11.78, 19.92]], Zâmbia: [["Lusaka", -15.42, 28.28], ["Cataratas Vitória", -17.85, 25.85]],
  Maláui: [["Lilongué", -13.97, 33.79]], Moçambique: [["Maputo", -25.9, 32.5], ["Beira", -19.75, 34.8], ["Nampula", -15.12, 39.27], ["Tete", -16.16, 33.59]],
  Zimbabué: [["Harare", -17.83, 31.05]], Botsuana: [["Gaborone", -24.65, 25.91], ["Maun", -19.98, 23.42]], Namíbia: [["Vinduque", -22.56, 17.08], ["Swakopmund", -22.65, 14.6]],
  "África do Sul": [["Cidade do Cabo", -33.95, 18.55], ["Joanesburgo", -26.2, 28.05], ["Durban", -29.85, 30.95], ["Port Elizabeth", -33.9, 25.5], ["Bloemfontein", -29.12, 26.21], ["Upington", -28.45, 21.24]],
  Madagáscar: [["Antananarivo", -18.88, 47.51], ["Toliara", -23.35, 43.75]], Maurícia: [["Port Louis", -20.2, 57.55]], Reunião: [["Saint-Denis", -20.95, 55.5]],
  // Médio Oriente e Ásia
  Israel: [["Jerusalém", 31.77, 35.21]], Jordânia: [["Amã", 31.95, 35.93], ["Petra", 30.33, 35.44]], Síria: [["Damasco", 33.51, 36.29]],
  Iraque: [["Bagdade", 33.31, 44.37], ["Baçorá", 30.5, 47.8]], Kuwait: [["Cidade do Kuwait", 29.3, 47.9]],
  "Arábia Saudita": [["Riade", 24.71, 46.68], ["Meca", 21.42, 39.85], ["Medina", 24.47, 39.61], ["Jidá", 21.5, 39.25], ["Dammam", 26.4, 50.0], ["Tabuk", 28.38, 36.57]],
  Catar: [["Doha", 25.3, 51.45]], "Emirados Árabes Unidos": [["Dubai", 25.15, 55.3], ["Abu Dhabi", 24.4, 54.5]], Omã: [["Mascate", 23.55, 58.35], ["Salalá", 17.05, 54.1]],
  Iémen: [["Sana", 15.37, 44.19], ["Áden", 12.85, 45.0], ["Socotra", 12.5, 53.9]],
  Irão: [["Teerão", 35.69, 51.39], ["Isfahan", 32.65, 51.67], ["Mashhad", 36.3, 59.6], ["Shiraz", 29.59, 52.58], ["Tabriz", 38.08, 46.29], ["Bandar Abbas", 27.25, 56.3], ["Zahedan", 29.5, 60.86]],
  Azerbaijão: [["Baku", 40.4, 49.8]], Turquemenistão: [["Asgabate", 37.95, 58.38]], Usbequistão: [["Tasquente", 41.3, 69.24], ["Samarcanda", 39.65, 66.96], ["Nukus", 42.46, 59.6]],
  Cazaquistão: [["Astana", 51.17, 71.43], ["Almaty", 43.24, 76.9], ["Aktobe", 50.28, 57.17], ["Aktau", 43.65, 51.25], ["Oral", 51.23, 51.37]], Quirguistão: [["Bisqueque", 42.87, 74.57]], Tajiquistão: [["Duchambé", 38.56, 68.79]],
  Afeganistão: [["Cabul", 34.53, 69.17], ["Kandahar", 31.62, 65.71], ["Herat", 34.35, 62.2]], Paquistão: [["Islamabade", 33.68, 73.05], ["Carachi", 24.95, 67.1], ["Lahore", 31.55, 74.34], ["Quetta", 30.18, 67.0]],
  Índia: [["Nova Deli", 28.61, 77.21], ["Bombaim", 19.1, 72.95], ["Calcutá", 22.57, 88.36], ["Bangalore", 12.97, 77.59], ["Chennai", 13.05, 80.2], ["Hyderabad", 17.39, 78.49], ["Goa", 15.4, 74.0],
    ["Jaipur", 26.91, 75.79], ["Agra", 27.18, 78.02], ["Varanasi", 25.32, 82.97], ["Ahmedabad", 23.02, 72.57], ["Nagpur", 21.15, 79.09], ["Leh", 34.15, 77.58], ["Guwahati", 26.14, 91.74], ["Kochi", 9.95, 76.35]],
  Nepal: [["Catmandu", 27.72, 85.32], ["Monte Evereste", 27.99, 86.93]], Butão: [["Timbu", 27.47, 89.64]], Bangladexe: [["Daca", 23.81, 90.41]], "Sri Lanka": [["Colombo", 6.95, 79.95]],
  China: [["Pequim", 39.9, 116.4], ["Xangai", 31.2, 121.4], ["Hong Kong", 22.4, 114.15], ["Macau", 22.2, 113.55], ["Cantão", 23.13, 113.26], ["Chengdu", 30.57, 104.07], ["Xian", 34.34, 108.94], ["Wuhan", 30.59, 114.3],
    ["Lassa, Tibete", 29.65, 91.14], ["Urumqi", 43.83, 87.62], ["Harbin", 45.8, 126.53], ["Kunming", 25.04, 102.71], ["Kashgar", 39.47, 75.99], ["Dunhuang", 40.14, 94.66], ["Lanzhou", 36.06, 103.83], ["Golmud", 36.4, 94.9],
    ["Hainan", 19.2, 109.75], ["Hohhot", 40.84, 111.75], ["Shenyang", 41.8, 123.43], ["Chongqing", 29.56, 106.55], ["Hotan", 37.11, 79.92]],
  Taiwan: [["Taipé", 25.03, 121.53]], Mongólia: [["Ulan Bator", 47.89, 106.91], ["Dalanzadgad", 43.57, 104.43], ["Khovd", 48.0, 91.64]],
  "Coreia do Sul": [["Seul", 37.57, 126.98], ["Busan", 35.2, 129.05]], "Coreia do Norte": [["Pyongyang", 39.03, 125.75]],
  Japão: [["Tóquio", 35.7, 139.65], ["Quioto", 35.01, 135.77], ["Osaca", 34.7, 135.5], ["Hiroxima", 34.42, 132.45], ["Sapporo", 43.06, 141.35], ["Fukuoka", 33.55, 130.4], ["Monte Fuji", 35.36, 138.73], ["Sendai", 38.27, 140.85], ["Nagasáqui", 32.78, 129.9], ["Okinawa", 26.45, 127.85]],
  Mianmar: [["Rangum", 16.85, 96.15], ["Mandalay", 21.97, 96.08]], Tailândia: [["Banguecoque", 13.76, 100.5], ["Chiang Mai", 18.79, 98.98], ["Phuket", 7.95, 98.35]], Laos: [["Vienciana", 17.97, 102.63]],
  Camboja: [["Phnom Penh", 11.56, 104.92], ["Angkor Wat", 13.41, 103.87]], Vietname: [["Hanói", 21.03, 105.85], ["Cidade de Ho Chi Minh", 10.8, 106.65], ["Da Nang", 16.0, 108.15]],
  Malásia: [["Kuala Lumpur", 3.14, 101.69], ["Kuching", 1.5, 110.35], ["Kota Kinabalu", 5.95, 116.15]], Singapura: [["Singapura", 1.36, 103.82]], Brunei: [["Bandar Seri Begawan", 4.85, 114.9]],
  Indonésia: [["Jacarta", -6.25, 106.85], ["Bali", -8.45, 115.15], ["Surabaia", -7.3, 112.7], ["Medan", 3.55, 98.67], ["Palembang", -2.98, 104.75], ["Macáçar", -5.15, 119.5], ["Pontianak", 0.0, 109.4], ["Balikpapan", -1.2, 116.85], ["Jayapura", -2.6, 140.6], ["Manado", 1.4, 124.9], ["Ambon", -3.65, 128.2], ["Padang", -0.95, 100.42]],
  "Timor-Leste": [["Díli", -8.6, 125.6]], Filipinas: [["Manila", 14.6, 121.05], ["Cebu", 10.35, 123.85], ["Davao", 7.15, 125.5]],
  Rússia: [["Kazan", 55.8, 49.11], ["Samara", 53.2, 50.2], ["Astracã", 46.35, 48.04], ["Penza", 53.2, 45.02], ["Kotlas", 61.25, 46.65], ["Ufa", 54.74, 55.97], ["Perm", 58.01, 56.25], ["Ecaterimburgo", 56.84, 60.61], ["Omsk", 54.99, 73.37], ["Novosibirsk", 55.03, 82.92], ["Krasnoyarsk", 56.01, 92.87],
    ["Irkutsk", 52.29, 104.28], ["Yakutsk", 62.03, 129.73], ["Vladivostoque", 43.2, 132.0], ["Khabarovsk", 48.48, 135.08], ["Magadan", 59.6, 150.8], ["Petropavlovsk", 53.1, 158.6], ["Norilsk", 69.35, 88.2], ["Tiksi", 71.6, 128.8], ["Vorkuta", 67.5, 64.04],
    ["Surgut", 61.25, 73.4], ["Salekhard", 66.53, 66.6], ["Oymyakon", 63.46, 142.79], ["Anadyr", 64.75, 177.4], ["Chita", 52.03, 113.5], ["Yuzhno-Sakhalinsk", 46.96, 142.74], ["Dikson", 73.5, 80.7], ["Pevek", 69.7, 170.4]],
  Esvalbarda: [["Longyearbyen", 78.2, 15.6]],
  // Oceânia
  Austrália: [["Sydney", -33.85, 151.1], ["Melbourne", -37.8, 145.05], ["Brisbane", -27.47, 152.95], ["Perth", -31.95, 115.9], ["Adelaide", -34.9, 138.65], ["Darwin", -12.5, 130.95], ["Alice Springs", -23.7, 133.88], ["Uluru", -25.34, 131.03],
    ["Cairns", -16.95, 145.7], ["Hobart, Tasmânia", -42.85, 147.3], ["Camberra", -35.28, 149.13], ["Broome", -17.95, 122.3], ["Kalgoorlie", -30.75, 121.47], ["Broken Hill", -31.95, 141.45], ["Mount Isa", -20.73, 139.49], ["Townsville", -19.3, 146.7], ["Port Hedland", -20.4, 118.65], ["Coober Pedy", -29.01, 134.76]],
  "Nova Zelândia": [["Auckland", -36.9, 174.8], ["Wellington", -41.25, 174.85], ["Christchurch", -43.53, 172.55], ["Queenstown", -45.03, 168.66], ["Rotorua", -38.14, 176.25]],
  "Papua-Nova Guiné": [["Port Moresby", -9.4, 147.2], ["Lae", -6.65, 146.95], ["Mount Hagen", -5.86, 144.23]], Fiji: [["Suva", -18.05, 178.4]], "Nova Caledónia": [["Nouméa", -22.2, 166.5]],
  Vanuatu: [["Port Vila", -17.7, 168.35]], "Ilhas Salomão": [["Honiara", -9.5, 160.0]], Samoa: [["Apia", -13.9, -171.8]], Taiti: [["Papeete", -17.6, -149.45]],
  Antártida: [["Estação McMurdo", -77.8, 166.8], ["Estação Palmer", -64.8, -63.9], ["Base Esperanza", -63.45, -57.05], ["Base Mawson", -67.65, 62.9], ["Base Casey", -66.35, 110.6], ["Dumont d'Urville", -66.75, 140.0], ["Vostok", -78.46, 106.84], ["Monte Vinson", -78.5, -85.6], ["Dome Fuji", -77.3, 39.7]],
};

// nome, latitude, longitude
export const WORLD_PLACES: Place[] = [
  ...EUROPE_PLACES,
  ...Object.entries(COUNTRIES).flatMap(([country, towns]) => towns.map(([n, lat, lon]): Place => [n === country ? n : `${n}, ${country}`, lat, lon])),
];

// Lagos e mares: a primeira caixa que servir (sul, norte, oeste, leste)
type Box = [string, number, number, number, number];
const LAKES: Box[] = [
  ["Lago Superior", 46.3, 49.2, -92.3, -84.3], ["Lago Michigan", 41.5, 46.2, -88.2, -84.7], ["Lago Huron", 43, 46.4, -84.7, -79.6], ["Lago Erie", 41.2, 43, -83.6, -78.7],
  ["Lago Ontário", 43, 44.4, -80, -76], ["Lago Winnipeg", 50.2, 54, -99.5, -96], ["Grande Lago do Urso", 64.7, 67.1, -125.2, -117], ["Grande Lago do Escravo", 60.7, 63, -117.2, -108.8],
  ["Lago Vitória", -3.2, 0.7, 31.4, 35], ["Lago Tanganica", -9, -3.2, 29, 31.3], ["Lago Maláui", -14.6, -9.4, 33.8, 35.4], ["Lago Turkana", 2.3, 4.7, 35.7, 36.8], ["Lago Baikal", 51.4, 56, 103.6, 110.2],
  ["Lago Titicaca", -16.7, -15.2, -70.2, -68.5], ["Lago Nicarágua", 11, 12.2, -86, -84.7], ["Lago Balcache", 44.8, 47, 73, 79.4], ["Mar de Aral", 43.5, 47, 58, 62],
];
const WORLD_SEAS: Box[] = [
  ["Mar Cáspio", 36, 47.7, 46, 55], ["Mar Mediterrâneo", 30, 37, -5.6, 36.5], ["Mar Vermelho", 12.5, 30, 32, 43.5], ["Golfo Pérsico", 23.5, 30.6, 47.5, 56.5], ["Mar da Arábia", 5, 25.5, 51, 77.5],
  ["Golfo de Bengala", 5, 23, 78, 98], ["Mar do Sul da China", 0, 23, 100, 121], ["Mar Amarelo", 31, 41.2, 117, 127], ["Mar do Japão", 34, 52, 127.5, 142], ["Mar de Okhotsk", 44, 62, 137, 160],
  ["Mar de Bering", 52, 66, 162, 180], ["Mar de Bering", 52, 66, -180, -158], ["Golfo do Alasca", 54, 61.5, -158, -132], ["Golfo da Califórnia", 23, 32, -115, -106.5],
  ["Golfo do México", 18, 31, -98.5, -81], ["Mar das Caraíbas", 8.5, 22, -89, -60], ["Baía de Hudson", 51, 66, -95.5, -77], ["Baía de Baffin", 66, 78.5, -80, -50],
  ["Golfo da Guiné", -5, 6.5, -5, 10], ["Canal de Moçambique", -26, -11, 33, 48], ["Mar da Tasmânia", -46, -29, 149, 174], ["Mar de Coral", -29, -9, 143, 168],
  ["Mar de Barents", 68, 80, 18, 66], ["Mar da Gronelândia", 70, 82, -26, 15],
];
const inBox = (lat: number, lon: number) => ([, s, n, w, e]: Box) => lat >= s && lat <= n && lon >= w && lon <= e;
export function waterName(lat: number, lon: number, lake: boolean) {
  if (lake) return LAKES.find(inBox(lat, lon))?.[0] ?? "Lago";
  const sea = [...SEAS, ...WORLD_SEAS].find(inBox(lat, lon));
  if (sea) return sea[0];
  if (lat > 71) return "Oceano Glacial Ártico";
  if (lat < -60) return "Oceano Glacial Antártico";
  if (lon < 20 && lon > (lat > 8 ? -98 : -69)) return lat > 0 ? "Oceano Atlântico" : "Atlântico Sul";
  return lon >= 20 && lon < (lat > 0 ? 100 : 146) ? "Oceano Índico" : "Oceano Pacífico";
}

// ---------- Onde se está ----------
export function nearestPlace(lat: number, lon: number, list: Place[] = WORLD_PLACES) {
  const kx = 111.32 * Math.cos(lat * Math.PI / 180);
  let best = list[0], far = Infinity, dx = 0, dy = 0;
  for (const p of list) {
    const y = (lat - p[1]) * 111.32;
    if (Math.abs(y) > far) continue;
    const x = (((lon - p[2] + 540) % 360) - 180) * kx, d = Math.hypot(x, y);
    if (d < far) { far = d; best = p; dx = x; dy = y; }
  }
  const dirs = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
  return { name: best[0], far, dir: dirs[Math.round(((Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360) / 45) % 8] };
}
