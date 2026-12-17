using Modeller;

namespace Masaustu
{
    // Mobil uygulamadan gelen bir raporun fotoğraflarını (ya da teslim imzasını) gösterir.
    // Ekranda yalnızca bir kaydırılabilir alan olduğu için tasarımcı dosyası yok, kontroller burada oluşturulur.
    // Fotoğrafa tıklanırsa büyük hali Windows'un resim görüntüleyicisinde açılır.
    public class FotografFormu : Form
    {
        private readonly IslemKaydi satir;
        private readonly FlowLayoutPanel alan = new FlowLayoutPanel();

        public FotografFormu(IslemKaydi satir)
        {
            this.satir = satir;

            Text = "Fotoğraflar - " + satir.KullaniciAdi + ", " + Yardimci.Tarih(satir.Tarih);
            Size = new Size(900, 600);
            StartPosition = FormStartPosition.CenterParent;
            BackColor = Tema.Arka;
            ForeColor = Tema.Yazi;

            var aciklama = new Label
            {
                Text = satir.Aciklama,
                Dock = DockStyle.Top,
                AutoSize = false,
                Height = 50,
                Padding = new Padding(10),
                ForeColor = Tema.Yazi
            };

            alan.Dock = DockStyle.Fill;
            alan.AutoScroll = true;
            alan.Padding = new Padding(10);

            Controls.Add(alan);
            Controls.Add(aciklama);
            Tema.Uygula(this);

            Load += FotografFormu_Load;
        }

        private async void FotografFormu_Load(object? sender, EventArgs e)
        {
            foreach (string fotografId in satir.FotografIdleri)
            {
                try
                {
                    byte[] veri = await Api.DosyaGetir("api/fotograflar/" + fotografId);
                    var resim = new PictureBox
                    {
                        Image = Image.FromStream(new MemoryStream(veri)),
                        SizeMode = PictureBoxSizeMode.Zoom,
                        Size = new Size(260, 260),
                        Margin = new Padding(6),
                        BackColor = Tema.Kutu,
                        Cursor = Cursors.Hand
                    };
                    resim.Click += (s, a) => Yardimci.DosyayiAc(veri, "fotograf-" + fotografId + ".jpg");
                    alan.Controls.Add(resim);
                }
                catch (Exception hata)
                {
                    Yardimci.Hata(hata);
                    return;
                }
            }
        }
    }
}
