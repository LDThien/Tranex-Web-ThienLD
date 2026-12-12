/**
 * Architecture categories ("Danh mục kiến trúc"): one page per building type
 * at /[lang]/danh-muc/[slug]. Placeholder copy and photos — replace with the
 * company's own. Text is per locale; slugs, images and project links shared.
 */
import type { Locale } from "@/lib/i18n/types"
import type { categories } from "@/lib/projects"

type L = Record<Locale, string>
type ProjectCategory = keyof typeof categories

const unsplash = (id: string, w = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`

export type BuildingSection = {
  title: L
  intro: L
  /** Each point is shown as text beside its own photo. */
  points: { title: L; image: string; text: L }[]
}

type BuildingTypeRaw = {
  slug: string
  name: L
  /** English subtitle under the page title. */
  en: string
  image: string
  lead: L
  sections: BuildingSection[]
  /** Project categories (lib/projects) shown as examples of this type. */
  projects: ProjectCategory[]
}

const IMG = {
  townhouse: "photo-1600585154340-be6161a56a0c",
  townhouseLouver: "photo-1600047509807-ba8f99d2cdde",
  villa: "photo-1613490493576-7fde63acd811",
  villaPool: "photo-1613977257363-707ba9348227",
  villaGarden: "photo-1600596542815-ffad4c1539a9",
  resortPool: "photo-1582268611958-ebfd161ef9cf",
  hotel: "photo-1551882547-ff40c63fe5fa",
  apartment: "photo-1460317442991-0ec209397118",
  apartmentBlock: "photo-1545324418-cc1a3fa10c00",
  factory: "photo-1586528116311-ad8dd3c8310d",
  precast: "photo-1541888946425-d81bb19240f5",
  machines: "photo-1517089596392-fb9a9033e05b",
  materials: "photo-1504307651254-35680f356dfd",
  bim: "photo-1503387762-592deb58ef4e",
  meeting: "photo-1517048676732-d65bc937f952",
  office: "photo-1486406146926-c627a92ad1ab",
  facade: "photo-1460574283810-2aab119d8511",
  elderly: "photo-1576765608535-5f04d1e3f289",
  houseCourt: "photo-1600566753190-17f0baa2a6c3",
  school: "photo-1503676260728-1c00da094a0b",
  houseGarden: "photo-1564013799919-ab600027ffc6",
  hospital: "photo-1538108149393-fbbd81895907",
}

const TYPES: BuildingTypeRaw[] = [
  {
    slug: "nha-pho",
    name: { vi: "Nhà phố", ja: "タウンハウス" },
    en: "Townhouse",
    image: unsplash(IMG.townhouse, 2000),
    lead: {
      vi: "Nhà phố là nơi ở và cũng thường là nơi kinh doanh của cả gia đình. Trên những lô đất hẹp và sâu, TRANEX tối ưu từng mét vuông để có đủ ánh sáng, gió và công năng, đồng thời giữ mặt tiền gọn gàng, bền đẹp theo thời gian.",
      ja: "タウンハウスは家族の住まいであり、多くの場合は商いの場でもあります。間口が狭く奥行きの深い敷地でも、TRANEXは一平方メートルごとに採光・通風・機能を最適化し、長く美しさを保つファサードを実現します。",
    },
    sections: [
      {
        title: { vi: "Tối ưu không gian trên lô đất hẹp", ja: "狭小敷地を最大限に活かす" },
        intro: {
          vi: "Mặt bằng được nghiên cứu trên mô hình BIM ngay từ đầu, để mỗi tầng đều sáng, thoáng và dễ sử dụng.",
          ja: "計画初期からBIMモデルで平面を検討し、各階が明るく風通しよく使いやすい空間になるよう設計します。",
        },
        points: [
          {
            title: { vi: "Giếng trời và thông gió xuyên suốt", ja: "吹き抜けと通風計画" },
            image: unsplash(IMG.townhouseLouver, 1200),
            text: {
              vi: "Giếng trời, cầu thang thoáng và ô cửa đối lưu đưa ánh sáng tự nhiên vào sâu trong nhà, giảm nhu cầu dùng đèn và điều hòa.",
              ja: "吹き抜け、開放的な階段、対面する窓で自然光と風を奥まで導き、照明や空調への依存を減らします。",
            },
          },
          {
            title: { vi: "Tầng trệt linh hoạt", ja: "用途を変えられる1階" },
            image: unsplash(IMG.houseCourt, 1200),
            text: {
              vi: "Tầng trệt có thể làm cửa hàng, văn phòng hay gara, dễ dàng chuyển đổi công năng khi nhu cầu gia đình thay đổi.",
              ja: "1階は店舗・事務所・ガレージとして使え、家族の暮らしの変化に合わせて用途を変更できます。",
            },
          },
        ],
      },
      {
        title: { vi: "Mặt tiền bền đẹp, thi công gọn", ja: "美しく長持ちするファサードと確かな施工" },
        intro: {
          vi: "Nhà phố nằm giữa khu dân cư đông đúc, vì vậy chất lượng mặt tiền và cách tổ chức công trường đều quan trọng như nhau.",
          ja: "住宅が密集する街なかでは、ファサードの品質と現場の段取りが同じように重要です。",
        },
        points: [
          {
            title: { vi: "Lam chắn nắng và vật liệu ít bảo trì", ja: "日除けルーバーとメンテナンス性の高い素材" },
            image: unsplash(IMG.facade, 1200),
            text: {
              vi: "Lam gỗ, lam nhôm và sơn ngoại thất chuyên dụng giúp giảm nắng nóng hướng Tây và giữ màu lâu dài.",
              ja: "木製・アルミルーバーと外装専用塗料で西日の熱を抑え、色あせを防ぎます。",
            },
          },
          {
            title: { vi: "Thi công an toàn cho nhà liền kề", ja: "隣家に配慮した安全な施工" },
            image: unsplash(IMG.materials, 1200),
            text: {
              vi: "Biện pháp chống đỡ, che chắn và lịch thi công được lập sẵn để hạn chế ảnh hưởng tới nhà bên cạnh và người qua đường.",
              ja: "山留め・養生・工程を事前に計画し、隣家や通行人への影響を最小限に抑えます。",
            },
          },
        ],
      },
    ],
    projects: ["townhouse"],
  },
  {
    slug: "biet-thu",
    name: { vi: "Biệt thự", ja: "邸宅・ヴィラ" },
    en: "Villa",
    image: unsplash(IMG.villa, 2000),
    lead: {
      vi: "Biệt thự là nơi thể hiện rõ nhất phong cách sống của gia chủ. TRANEX đồng hành từ ý tưởng kiến trúc, cảnh quan, nội thất đến thi công hoàn thiện, để ngôi nhà vừa đẹp vừa thật sự dễ sống.",
      ja: "邸宅は住まい手のライフスタイルが最も表れる建物です。TRANEXは建築コンセプト、ランドスケープ、インテリアから施工・仕上げまで一貫して手がけ、美しく暮らしやすい住まいをつくります。",
    },
    sections: [
      {
        title: { vi: "Kiến trúc gắn với thiên nhiên", ja: "自然とつながる建築" },
        intro: {
          vi: "Nhà, sân vườn và hồ bơi được thiết kế cùng nhau như một tổng thể thống nhất.",
          ja: "建物・庭・プールを一体として計画し、統一感のある住環境をつくります。",
        },
        points: [
          {
            title: { vi: "Không gian mở ra sân vườn", ja: "庭へひらく空間" },
            image: unsplash(IMG.villaPool, 1200),
            text: {
              vi: "Cửa kính lớn, hiên rộng và sàn liền mạch nối phòng khách với sân vườn, hồ bơi, cho cảm giác rộng rãi quanh năm.",
              ja: "大開口と深い軒、段差のない床でリビングと庭・プールをつなぎ、一年中ひろがりを感じられます。",
            },
          },
          {
            title: { vi: "Vật liệu tự nhiên, chọn lọc", ja: "厳選した自然素材" },
            image: unsplash(IMG.houseGarden, 1200),
            text: {
              vi: "Gỗ, đá và bê tông hoàn thiện được phối hợp tinh tế, vừa sang trọng vừa phù hợp khí hậu nhiệt đới.",
              ja: "木・石・打放しコンクリートを繊細に組み合わせ、上質さと熱帯気候への適性を両立します。",
            },
          },
        ],
      },
      {
        title: { vi: "Tiện nghi và riêng tư", ja: "快適さとプライバシー" },
        intro: {
          vi: "Hệ thống kỹ thuật được tính toán đồng bộ trên mô hình BIM, để mọi tiện nghi vận hành êm ái và bền bỉ.",
          ja: "設備をBIMモデル上で統合的に計画し、あらゆる設備が静かに、長く機能するようにします。",
        },
        points: [
          {
            title: { vi: "Nhà thông minh, tiết kiệm năng lượng", ja: "スマートホームと省エネ" },
            image: unsplash(IMG.villaGarden, 1200),
            text: {
              vi: "Điều khiển chiếu sáng, rèm, điều hòa và an ninh tập trung; điện mặt trời áp mái giảm chi phí vận hành.",
              ja: "照明・カーテン・空調・セキュリティを一元制御し、屋根置き太陽光発電でランニングコストを抑えます。",
            },
          },
          {
            title: { vi: "Phân khu rõ ràng", ja: "明快なゾーニング" },
            image: unsplash(IMG.houseCourt, 1200),
            text: {
              vi: "Khu tiếp khách, sinh hoạt gia đình và nghỉ ngơi được tách bạch, giữ sự riêng tư cho từng thành viên.",
              ja: "来客・家族・就寝のゾーンを明確に分け、家族一人ひとりのプライバシーを守ります。",
            },
          },
        ],
      },
    ],
    projects: ["villa", "resortVilla"],
  },
  {
    slug: "khach-san",
    name: { vi: "Khách sạn", ja: "ホテル" },
    en: "Hotel & Resort",
    image: unsplash(IMG.hotel, 2000),
    lead: {
      vi: "Với khách sạn và resort, kiến trúc chính là trải nghiệm của khách lưu trú. TRANEX cân bằng giữa dấu ấn thiết kế, hiệu quả vận hành và tiến độ khai trương, giúp chủ đầu tư sớm đưa công trình vào kinh doanh.",
      ja: "ホテルやリゾートでは、建築そのものが宿泊体験になります。TRANEXはデザイン性、運営効率、開業スケジュールのバランスをとり、事業主の早期開業を支えます。",
    },
    sections: [
      {
        title: { vi: "Thiết kế tạo nên trải nghiệm", ja: "体験をつくるデザイン" },
        intro: {
          vi: "Từ sảnh đón, phòng nghỉ đến hồ bơi, mỗi không gian được thiết kế theo hành trình của khách.",
          ja: "ロビーから客室、プールまで、ゲストの動線に沿って各空間をデザインします。",
        },
        points: [
          {
            title: { vi: "Bản sắc riêng cho từng dự án", ja: "プロジェクトごとの個性" },
            image: unsplash(IMG.resortPool, 1200),
            text: {
              vi: "Kiến trúc lấy cảm hứng từ cảnh quan và văn hóa địa phương, tạo hình ảnh dễ nhớ cho thương hiệu.",
              ja: "地域の景観や文化から着想を得た建築で、ブランドの記憶に残るイメージをつくります。",
            },
          },
          {
            title: { vi: "Phòng nghỉ yên tĩnh, tiện nghi", ja: "静かで快適な客室" },
            image: unsplash(IMG.houseCourt, 1200),
            text: {
              vi: "Cách âm giữa các phòng, ánh sáng dịu và bố trí nội thất hợp lý mang lại giấc ngủ trọn vẹn cho khách.",
              ja: "客室間の遮音、やわらかな照明、合理的な家具配置で上質な眠りを提供します。",
            },
          },
        ],
      },
      {
        title: { vi: "Vận hành hiệu quả, tiến độ đảm bảo", ja: "効率的な運営と確実な工程" },
        intro: {
          vi: "Khu dịch vụ và hệ thống kỹ thuật được thiết kế để vận hành bền vững, tiết kiệm trong nhiều năm.",
          ja: "バックヤードと設備を長期にわたり効率よく運営できるよう計画します。",
        },
        points: [
          {
            title: { vi: "Luồng phục vụ tách biệt", ja: "ゲストとサービスの動線分離" },
            image: unsplash(IMG.meeting, 1200),
            text: {
              vi: "Lối đi nhân viên, kho và bếp được tách khỏi khu vực của khách, giúp phục vụ nhanh và chuyên nghiệp.",
              ja: "スタッフ動線・倉庫・厨房をゲストエリアから分離し、迅速でプロフェッショナルなサービスを実現します。",
            },
          },
          {
            title: { vi: "Rút ngắn thời gian thi công", ja: "工期短縮" },
            image: unsplash(IMG.precast, 1200),
            text: {
              vi: "Cấu kiện bê tông đúc sẵn và lập kế hoạch trên BIM giúp khai trương đúng mùa du lịch.",
              ja: "プレキャストコンクリートとBIMによる計画で、観光シーズンに合わせた開業を可能にします。",
            },
          },
        ],
      },
    ],
    projects: [],
  },
  {
    slug: "chung-cu",
    name: { vi: "Chung cư", ja: "マンション" },
    en: "Apartment",
    image: unsplash(IMG.apartment, 2000),
    lead: {
      vi: "Chung cư là nơi hàng trăm gia đình cùng sinh sống, nên chất lượng phải đồng đều đến từng căn hộ. TRANEX thiết kế và thi công chung cư với trọng tâm là an toàn, tiện nghi và giá trị lâu dài cho cư dân lẫn chủ đầu tư.",
      ja: "マンションは数百の家族が暮らす建物であり、すべての住戸で均一な品質が求められます。TRANEXは安全性、快適性、そして住民と事業主双方にとっての長期的な価値を重視して設計・施工します。",
    },
    sections: [
      {
        title: { vi: "Căn hộ đáng sống", ja: "住み心地のよい住戸" },
        intro: {
          vi: "Mỗi căn hộ được tối ưu về ánh sáng, thông gió và công năng sử dụng.",
          ja: "各住戸の採光・通風・使い勝手を最適化します。",
        },
        points: [
          {
            title: { vi: "Mặt bằng căn hộ hợp lý", ja: "合理的な住戸プラン" },
            image: unsplash(IMG.apartmentBlock, 1200),
            text: {
              vi: "Phòng nào cũng có cửa sổ, hạn chế hành lang thừa và bố trí kho, lô gia tiện dụng.",
              ja: "すべての居室に窓を設け、無駄な廊下を減らし、収納とバルコニーを使いやすく配置します。",
            },
          },
          {
            title: { vi: "Cách âm và riêng tư", ja: "遮音とプライバシー" },
            image: unsplash(IMG.houseCourt, 1200),
            text: {
              vi: "Sàn và tường ngăn giữa các căn được thiết kế cách âm, cửa sổ bố trí so le để tránh nhìn thẳng vào nhau.",
              ja: "住戸間の床・壁に遮音設計を施し、窓をずらして配置して視線が交わらないようにします。",
            },
          },
        ],
      },
      {
        title: { vi: "Kết cấu và hạ tầng bền vững", ja: "耐久性の高い構造と設備" },
        intro: {
          vi: "Công nghệ đúc sẵn và BIM giúp kiểm soát chất lượng, tiến độ của công trình nhiều tầng.",
          ja: "プレキャスト技術とBIMで、高層建物の品質と工程を管理します。",
        },
        points: [
          {
            title: { vi: "Bê tông đúc sẵn chất lượng cao", ja: "高品質なプレキャストコンクリート" },
            image: unsplash(IMG.precast, 1200),
            text: {
              vi: "Cấu kiện sản xuất tại nhà máy có chất lượng đồng đều, lắp dựng nhanh và giảm bụi, ồn tại công trường.",
              ja: "工場生産の部材は品質が均一で、施工が速く、現場の粉じんや騒音も減らせます。",
            },
          },
          {
            title: { vi: "An ninh và tiện ích chung", ja: "セキュリティと共用設備" },
            image: unsplash(IMG.office, 1200),
            text: {
              vi: "Kiểm soát ra vào, camera, phòng cháy chữa cháy và tiện ích chung được tích hợp ngay từ thiết kế.",
              ja: "入退室管理、防犯カメラ、防災設備、共用施設を設計段階から組み込みます。",
            },
          },
        ],
      },
    ],
    projects: [],
  },
  {
    slug: "nha-may",
    name: { vi: "Nhà máy", ja: "工場" },
    en: "Factory & Warehouse",
    image: unsplash(IMG.factory, 2000),
    lead: {
      vi: "Với nhà máy và kho xưởng, công trình phải phục vụ dây chuyền sản xuất và sớm đi vào hoạt động. TRANEX cung cấp giải pháp từ thiết kế, kết cấu đến thi công, giúp doanh nghiệp tối ưu chi phí đầu tư và vận hành.",
      ja: "工場・倉庫では、建物が生産ラインを支え、早期に稼働することが求められます。TRANEXは設計・構造から施工まで一貫して提供し、投資と運営のコストを最適化します。",
    },
    sections: [
      {
        title: { vi: "Thiết kế theo dây chuyền sản xuất", ja: "生産ラインに合わせた設計" },
        intro: {
          vi: "Mặt bằng nhà xưởng bắt đầu từ quy trình sản xuất và luồng hàng hóa của doanh nghiệp.",
          ja: "工場のレイアウトは、生産工程と物流の流れから計画します。",
        },
        points: [
          {
            title: { vi: "Khẩu độ lớn, dễ mở rộng", ja: "大スパンと拡張性" },
            image: unsplash(IMG.precast, 1200),
            text: {
              vi: "Kết cấu khẩu độ lớn ít cột giữa, dễ bố trí máy móc và mở rộng khi tăng công suất.",
              ja: "柱の少ない大スパン構造で機械配置がしやすく、生産拡大に合わせた増築も容易です。",
            },
          },
          {
            title: { vi: "Luồng hàng hóa hợp lý", ja: "合理的な物流動線" },
            image: unsplash(IMG.materials, 1200),
            text: {
              vi: "Bến xuất nhập, kho và khu sản xuất được bố trí liên hoàn, rút ngắn quãng đường vận chuyển.",
              ja: "荷捌き場・倉庫・生産エリアを連続して配置し、搬送距離を短縮します。",
            },
          },
        ],
      },
      {
        title: { vi: "Thi công nhanh, vận hành an toàn", ja: "短工期と安全な稼働" },
        intro: {
          vi: "Kết hợp bê tông đúc sẵn, máy thi công chuyên dụng và quản lý tiến độ chặt chẽ.",
          ja: "プレキャストコンクリート、専用建設機械、厳密な工程管理を組み合わせます。",
        },
        points: [
          {
            title: { vi: "Rút ngắn tiến độ", ja: "工期の短縮" },
            image: unsplash(IMG.machines, 1200),
            text: {
              vi: "Cấu kiện đúc sẵn được sản xuất song song với thi công móng, giúp nhà máy sớm đi vào hoạt động.",
              ja: "基礎工事と並行して部材を工場生産し、早期稼働を実現します。",
            },
          },
          {
            title: { vi: "An toàn và tiết kiệm năng lượng", ja: "安全性と省エネ" },
            image: unsplash(IMG.bim, 1200),
            text: {
              vi: "Phòng cháy chữa cháy, thông gió, chiếu sáng tự nhiên và điện mặt trời áp mái được tính toán đồng bộ.",
              ja: "防火・換気・自然採光・屋根置き太陽光発電を一体的に計画します。",
            },
          },
        ],
      },
    ],
    projects: [],
  },
  {
    slug: "vien-duong-lao",
    name: { vi: "Viện dưỡng lão", ja: "高齢者施設" },
    en: "Senior Living",
    image: unsplash(IMG.elderly, 2000),
    lead: {
      vi: "Viện dưỡng lão là ngôi nhà thứ hai của người cao tuổi và là nơi làm việc của đội ngũ chăm sóc. TRANEX thiết kế những không gian an toàn, ấm áp, giúp người cao tuổi sống độc lập và gia đình yên tâm.",
      ja: "高齢者施設は入居者にとっての第二の住まいであり、介護スタッフの職場でもあります。TRANEXは安全で温かみのある空間をつくり、入居者の自立した暮らしとご家族の安心を支えます。",
    },
    sections: [
      {
        title: { vi: "An toàn trong từng chi tiết", ja: "細部まで安全に" },
        intro: {
          vi: "Thiết kế không rào cản giúp người cao tuổi đi lại dễ dàng và hạn chế tai nạn.",
          ja: "バリアフリー設計で移動しやすく、事故を防ぎます。",
        },
        points: [
          {
            title: { vi: "Không bậc, có tay vịn", ja: "段差のない床と手すり" },
            image: unsplash(IMG.houseCourt, 1200),
            text: {
              vi: "Sàn liền mạch, chống trơn, hành lang rộng cho xe lăn và tay vịn dọc lối đi, phòng vệ sinh.",
              ja: "段差のない滑りにくい床、車いすが通れる広い廊下、通路とトイレの手すりを備えます。",
            },
          },
          {
            title: { vi: "Hỗ trợ chăm sóc", ja: "介護をしやすく" },
            image: unsplash(IMG.meeting, 1200),
            text: {
              vi: "Phòng điều dưỡng đặt ở vị trí dễ quan sát, kèm hệ thống gọi y tá tại giường và phòng tắm.",
              ja: "見守りやすい位置にスタッフステーションを置き、ベッドと浴室にナースコールを設置します。",
            },
          },
        ],
      },
      {
        title: { vi: "Không gian ấm áp như ở nhà", ja: "わが家のような温かさ" },
        intro: {
          vi: "Ánh sáng tự nhiên, cây xanh và không gian sinh hoạt chung giúp tinh thần luôn thoải mái.",
          ja: "自然光、緑、共用のくつろぎ空間で、心穏やかに過ごせる環境をつくります。",
        },
        points: [
          {
            title: { vi: "Sân vườn trị liệu", ja: "癒しの庭" },
            image: unsplash(IMG.houseGarden, 1200),
            text: {
              vi: "Vườn dạo bộ và khu trồng cây khuyến khích vận động nhẹ và giao lưu giữa các cụ.",
              ja: "散策路や菜園で軽い運動と入居者同士の交流を促します。",
            },
          },
          {
            title: { vi: "Phòng ở riêng tư, ấm cúng", ja: "プライバシーのある居室" },
            image: unsplash(IMG.villaGarden, 1200),
            text: {
              vi: "Phòng có cửa sổ lớn, vật liệu ấm áp và chỗ để kỷ vật cá nhân, tạo cảm giác như ở chính ngôi nhà của mình.",
              ja: "大きな窓、温かみのある素材、思い出の品を飾れる場所で、自宅のような居室にします。",
            },
          },
        ],
      },
    ],
    projects: [],
  },
  {
    slug: "nha-tre",
    name: { vi: "Nhà trẻ", ja: "保育園・幼稚園" },
    en: "Nursery & Kindergarten",
    image: unsplash(IMG.school, 2000),
    lead: {
      vi: "Nhà trẻ là môi trường đầu tiên trẻ học, chơi và lớn lên ngoài gia đình. TRANEX tạo nên những ngôi trường an toàn, nhiều ánh sáng và gần gũi thiên nhiên, để trẻ được khám phá còn thầy cô dễ dàng chăm sóc.",
      ja: "保育園・幼稚園は、子どもが家庭の外で初めて学び、遊び、育つ場所です。TRANEXは安全で光にあふれ、自然を身近に感じられる園舎をつくり、子どもの好奇心と先生の見守りを支えます。",
    },
    sections: [
      {
        title: { vi: "An toàn là ưu tiên số một", ja: "安全を第一に" },
        intro: {
          vi: "Mọi chi tiết đều được thiết kế theo tầm vóc và thói quen của trẻ nhỏ.",
          ja: "すべてのディテールを子どもの体格と行動に合わせて設計します。",
        },
        points: [
          {
            title: { vi: "Vật liệu và chi tiết an toàn", ja: "安全な素材とディテール" },
            image: unsplash(IMG.materials, 1200),
            text: {
              vi: "Góc bo tròn, sàn mềm chống trơn, kính an toàn và vật liệu không độc hại trong toàn bộ trường.",
              ja: "角を丸め、やわらかく滑りにくい床、安全ガラス、無害な素材を園全体に採用します。",
            },
          },
          {
            title: { vi: "Dễ quan sát, dễ sơ tán", ja: "見守りやすく避難しやすい" },
            image: unsplash(IMG.houseGarden, 1200),
            text: {
              vi: "Lớp học mở ra sân chơi, lối thoát hiểm ngắn và rõ ràng giúp thầy cô bao quát trẻ mọi lúc.",
              ja: "保育室を園庭にひらき、短く明快な避難経路で、先生がいつでも子どもを見渡せます。",
            },
          },
        ],
      },
      {
        title: { vi: "Không gian khơi gợi sự tò mò", ja: "好奇心を育む空間" },
        intro: {
          vi: "Kiến trúc trở thành một phần của việc học qua màu sắc, ánh sáng và thiên nhiên.",
          ja: "色、光、自然を通して、建築そのものが学びの一部になります。",
        },
        points: [
          {
            title: { vi: "Sân chơi và vườn cây", ja: "園庭と菜園" },
            image: unsplash(IMG.villaGarden, 1200),
            text: {
              vi: "Sân chơi nhiều cấp độ, vườn rau và góc cát giúp trẻ vận động, khám phá thiên nhiên mỗi ngày.",
              ja: "高低差のある園庭、菜園、砂場で、毎日体を動かし自然にふれられます。",
            },
          },
          {
            title: { vi: "Lớp học sáng và thoáng", ja: "明るく風通しのよい保育室" },
            image: unsplash(IMG.office, 1200),
            text: {
              vi: "Cửa sổ thấp vừa tầm mắt trẻ, thông gió tự nhiên và cách âm giữa các lớp giúp trẻ tập trung, khỏe mạnh.",
              ja: "子どもの目線の低い窓、自然換気、保育室間の遮音で、集中できる健康的な環境にします。",
            },
          },
        ],
      },
    ],
    projects: [],
  },
  {
    slug: "phong-kham",
    name: { vi: "Phòng khám tư nhân", ja: "クリニック" },
    en: "Private Clinic",
    image: unsplash(IMG.facade, 2000),
    lead: {
      vi: "Phòng khám tư nhân cần vừa chuyên nghiệp vừa thân thiện, để bệnh nhân tin tưởng ngay từ lần đầu bước vào. TRANEX thiết kế phòng khám đáp ứng tiêu chuẩn y tế, vận hành hiệu quả và tạo được dấu ấn riêng cho thương hiệu.",
      ja: "クリニックには専門性と親しみやすさの両方が求められ、初めて訪れた患者にも信頼感を与える必要があります。TRANEXは医療基準を満たし、効率よく運営でき、ブランドの個性が伝わるクリニックを設計します。",
    },
    sections: [
      {
        title: { vi: "Trải nghiệm thân thiện cho bệnh nhân", ja: "患者にやさしい空間" },
        intro: {
          vi: "Từ quầy đón tiếp đến phòng khám, bệnh nhân luôn thấy rõ đường đi và cảm thấy thư thái.",
          ja: "受付から診察室まで、患者が迷わず、落ち着いて過ごせる空間にします。",
        },
        points: [
          {
            title: { vi: "Sảnh chờ thư giãn", ja: "くつろげる待合" },
            image: unsplash(IMG.office, 1200),
            text: {
              vi: "Ánh sáng ấm, vật liệu tự nhiên và chỗ ngồi thoải mái giúp giảm căng thẳng khi chờ khám.",
              ja: "温かな照明、自然素材、ゆったりした座席で、待ち時間の緊張をやわらげます。",
            },
          },
          {
            title: { vi: "Riêng tư khi thăm khám", ja: "診察時のプライバシー" },
            image: unsplash(IMG.meeting, 1200),
            text: {
              vi: "Phòng khám cách âm, lối đi tách biệt giữa bệnh nhân và nhân viên, bảo đảm sự riêng tư.",
              ja: "遮音された診察室と、患者・スタッフの動線分離でプライバシーを守ります。",
            },
          },
        ],
      },
      {
        title: { vi: "Đáp ứng tiêu chuẩn y tế", ja: "医療基準への対応" },
        intro: {
          vi: "Hệ thống kỹ thuật và vật liệu được chọn theo yêu cầu riêng của từng chuyên khoa.",
          ja: "診療科ごとの要件に合わせて設備と素材を選定します。",
        },
        points: [
          {
            title: { vi: "Vô khuẩn và dễ vệ sinh", ja: "清潔で掃除しやすい" },
            image: unsplash(IMG.bim, 1200),
            text: {
              vi: "Bề mặt kháng khuẩn, ít khe nối và thông gió lọc khí giúp kiểm soát nhiễm khuẩn.",
              ja: "抗菌仕上げ、目地の少ない面、フィルター付き換気で感染対策を行います。",
            },
          },
          {
            title: { vi: "Sẵn sàng cho thiết bị y tế", ja: "医療機器への備え" },
            image: unsplash(IMG.hospital, 1200),
            text: {
              vi: "Nguồn điện dự phòng, khí y tế và phòng chụp chiếu được thiết kế sẵn, dễ nâng cấp về sau.",
              ja: "非常用電源、医療ガス、画像診断室をあらかじめ計画し、将来の更新にも対応します。",
            },
          },
        ],
      },
    ],
    projects: [],
  },
  {
    slug: "benh-vien",
    name: { vi: "Bệnh viện", ja: "病院" },
    en: "Hospital",
    image: unsplash(IMG.hospital, 2000),
    lead: {
      vi: "Bệnh viện là công trình phức tạp bậc nhất, nơi kiến trúc, kết cấu và kỹ thuật phải phối hợp chính xác. TRANEX ứng dụng BIM trong suốt vòng đời dự án để bệnh viện vận hành an toàn, liên tục và hiệu quả.",
      ja: "病院は最も複雑な建物のひとつであり、建築・構造・設備の精密な連携が欠かせません。TRANEXはプロジェクト全体でBIMを活用し、安全で途切れることのない効率的な病院運営を支えます。",
    },
    sections: [
      {
        title: { vi: "Luồng di chuyển rõ ràng", ja: "明快な動線計画" },
        intro: {
          vi: "Bệnh nhân, nhân viên y tế, vật tư và cấp cứu đều có lối đi riêng, ngắn và an toàn.",
          ja: "患者・医療スタッフ・物品・救急それぞれに、短く安全な専用動線を設けます。",
        },
        points: [
          {
            title: { vi: "Phân khu chức năng hợp lý", ja: "合理的な部門配置" },
            image: unsplash(IMG.facade, 1200),
            text: {
              vi: "Khoa cấp cứu, phẫu thuật, chẩn đoán hình ảnh và nội trú được bố trí liên kết, rút ngắn thời gian xử lý.",
              ja: "救急・手術・画像診断・病棟を連携させて配置し、処置までの時間を短縮します。",
            },
          },
          {
            title: { vi: "Kiểm soát nhiễm khuẩn", ja: "感染対策" },
            image: unsplash(IMG.office, 1200),
            text: {
              vi: "Phân vùng sạch – bẩn, phòng áp lực âm và thông gió lọc khí được tính toán ngay từ thiết kế.",
              ja: "清潔・汚染ゾーンの区分、陰圧室、フィルター換気を設計段階から計画します。",
            },
          },
        ],
      },
      {
        title: { vi: "Hạ tầng kỹ thuật tin cậy", ja: "信頼性の高い設備インフラ" },
        intro: {
          vi: "Hệ thống MEP dày đặc được phối hợp trên mô hình BIM, tránh xung đột và dễ bảo trì.",
          ja: "高密度な設備をBIMモデル上で調整し、干渉を防ぎ、保守しやすくします。",
        },
        points: [
          {
            title: { vi: "Vận hành liên tục 24/7", ja: "24時間止まらない運営" },
            image: unsplash(IMG.machines, 1200),
            text: {
              vi: "Nguồn điện, nước và khí y tế đều có hệ thống dự phòng, bảo đảm bệnh viện không gián đoạn.",
              ja: "電気・水・医療ガスにバックアップ系統を設け、診療を途切れさせません。",
            },
          },
          {
            title: { vi: "Dễ mở rộng trong tương lai", ja: "将来の拡張に対応" },
            image: unsplash(IMG.bim, 1200),
            text: {
              vi: "Kết cấu và trục kỹ thuật dự phòng cho phép thêm khoa, thêm giường khi nhu cầu tăng.",
              ja: "構造と設備シャフトに余裕を持たせ、診療科や病床の増設に対応します。",
            },
          },
        ],
      },
    ],
    projects: [],
  },
]

export type BuildingType = {
  slug: string
  name: string
  en: string
  image: string
  lead: string
  sections: {
    title: string
    intro: string
    points: { title: string; image: string; text: string }[]
  }[]
  projects: ProjectCategory[]
}

const localize = (b: BuildingTypeRaw, locale: Locale): BuildingType => ({
  slug: b.slug,
  name: b.name[locale],
  en: b.en,
  image: b.image,
  lead: b.lead[locale],
  sections: b.sections.map((s) => ({
    title: s.title[locale],
    intro: s.intro[locale],
    points: s.points.map((p) => ({
      title: p.title[locale],
      image: p.image,
      text: p.text[locale],
    })),
  })),
  projects: b.projects,
})

export function getBuildingTypes(locale: Locale): BuildingType[] {
  return TYPES.map((b) => localize(b, locale))
}

export function getBuildingType(locale: Locale, slug: string) {
  const b = TYPES.find((t) => t.slug === slug)
  return b && localize(b, locale)
}

export function getBuildingTypeSlugs(): string[] {
  return TYPES.map((t) => t.slug)
}

/** Menu links to every category page. */
export function buildingTypeLinks(locale: Locale) {
  return TYPES.map((t) => ({
    label: t.name[locale],
    href: `/${locale}/danh-muc/${t.slug}`,
  }))
}

/** UI strings of the category pages. */
export function categoryText(locale: Locale) {
  const ja = locale === "ja"
  return {
    home: ja ? "トップ" : "Trang chủ",
    parent: ja ? "施工カテゴリー" : "Danh mục kiến trúc",
    works: (name: string) =>
      ja ? `${name}の施工事例` : `Công trình ${name.toLowerCase()} tiêu biểu`,
    viewMore: ja ? "施工事例をもっと見る" : "Xem thêm công trình",
    noWorks: ja
      ? "このカテゴリーの施工事例は現在準備中です。"
      : "Các công trình tiêu biểu của danh mục này đang được cập nhật.",
    allProjects: ja ? "すべての施工事例を見る" : "Xem tất cả dự án",
    others: ja ? "施工カテゴリー" : "Danh mục kiến trúc",
    current: ja ? "表示中" : "Đang xem",
    banner: {
      title: ja ? "BIMソリューション ― 設計・施工一貫体制 ―" : "Giải pháp BIM – Thiết kế & thi công tích hợp",
      text: ja
        ? "BIMモデルから竣工まで、ひとつの窓口でプロジェクト全体をサポートします。"
        : "Từ mô hình BIM đến công trình hoàn thiện — một đầu mối cho toàn bộ dự án.",
    },
    metaDescription: (name: string, lead: string) =>
      ja ? `${name}｜TRANEX — ${lead.slice(0, 90)}…` : `${name} | TRANEX — ${lead.slice(0, 120)}…`,
  }
}
