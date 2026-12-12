# الوحدة الثالثة: CSS (ص79–99)

أهداف الوحدة الثالثة (ص81): ما هي لغة CSS · أين تكتب كود CSS · تحديد العناصر (Select Elements) · خصائص الخطوط · خصائص القوائم · خصائص الألوان · خصائص الخلفيات · خصائص محاذاة النص · العنصران div و span.

[مذاكرة] أكواد هذا الملف منقولة حرفيًا من صور السلايدات.

## 3.1 ما هي لغة CSS (ص82)
- **CSS** هي اختصار **Cascading Style Sheet** وتعتبر **لغة تصميم وليس لغة برمجة** فهي تستخدم في **تصميم (تغيير مظهر أو تنسيق)** صفحات الويب التي يتم بناؤها بواسطة HTML.
- من خلالها يمكنك **تغيير ألوان العناصر، تحديد مواقعها وأحجامها، إضافة مؤثرات لها، جعل صفحات الويب متجاوبة** مع مختلف أحجام الشاشات لكي تظهر بشكل ملائم للمستخدم سواء كان يفتح الصفحة بواسطة هاتف، تابلت أو حاسب، بالإضافة إلى الكثير من الأمور.
- فيما يلي، مثال يوضح صفحة تتألف من كود HTML فقط ومن ثم وضعنا الصفحة نفسها بعد إضافة القليل من التحسينات عليها بواسطة CSS حتى تلاحظ الفرق. (صورتان: "الصفحة بدون CSS" نموذج دخول بسيط متلاصق، و"الصفحة نفسها مع CSS" نموذج دخول منسق بزر Login أزرق)

[فخ] CSS **لغة تصميم وليست لغة برمجة**.

## 3.2 أين تكتب كود CSS (ص83–85)
يوجد **ثلاث أساليب** يمكنك اتباعها حتى تضيف كود CSS في صفحات الويب وفق **ثلاث مستويات متدرجة يهيمن فيها المستوى الأدنى على المستوى الأعلى** وهي (ص83):

**1. أسلوب Inline CSS** (ص83)
يمكنك إضافة الخاصيّة **style لأي عنصر** في الصفحة وتمرير كود CSS لهذا العنصر كقيمة للخاصية Style.
```html
<!DOCTYPE html>
<html>
    <head>
    </head>
    <body>
        <h1 style="color:blue; text-align:center;">Hello World!</h1>
    </body>
</html>
```
- `color : blue` تغير لون العنصر h1 إلى اللون الأزرق.
- `text-align : center` تغير محاذاة العنصر h1 إلى منتصف الصفحة.
- **ملاحظة:** يجب وضع **فاصلة منقوطة ;** بعد كل خاصيّة يتم تعريفها. ويمكنك عدم وضع فاصلة منقوطة **لآخر خاصيّة** ولكن يفضل بأن تضعها دائمًا لأن هذا هو المتعارف عليه.

**2. أسلوب Internal CSS** (ص84)
يمكنك إضافة **العنصر style** في أي مكان في الصفحة وبداخله تستطيع إضافة خصائص CSS لأي عنصر موجود في الصفحة.
```html
<!DOCTYPE html>
<html>
    <head>
        <style>
            h1 {
                color: blue;
                text-align: center;
            }
        </style>
    </head>
    <body>
        <h1>Hello World!</h1>
    </body>
</html>
```
- **ملاحظة:** في حال وجود أكثر من عنصر h1 **سيتغير مظهرها جميعًا** لتظهر بالمنتصف وباللون الأزرق.

**3. أسلوب External CSS** (ص85)
يمكنك وضع كود CSS بداخل **ملف امتداده .css** ومن ثم تضمينه في الصفحة بواسطة **العنصر link** والذي **يجب وضعه في العنصر head**.
```html
<!DOCTYPE html>
<html>
    <head>
        <!-- هنا قمنا بتضمين الملف style.css الذي يحتوي كود التصميم -->
        <link rel="stylesheet" href="/tutorials/css/syntax/style.css">
    </head>
    <body>
        <h1>Hello World!</h1>
    </body>
</html>
```
كود الملف الخارجي style.css:
```css
h1 {
    color: blue;
    text-align: center;
}
```
[فخ] Inline = **الخاصية** style على العنصر · Internal = **العنصر** `<style>` في الصفحة · External = ملف **.css** يُضمَّن بالعنصر **link** داخل **head**.
[مذاكرة] نص السلايد حرفيًا: "يهيمن فيها المستوى الأدنى على المستوى الأعلى"، والترتيب المذكور: 1 Inline ثم 2 Internal ثم 3 External.

## 3.3 تحديد العناصر Select Elements (ص86–88)
- تحديد العناصر يقصد بها **الطرق التي يمكنك من خلالها تحديد العناصر** التي سيتم إضافة خصائص CSS لها وكل الطرق التي سنذكرها تسمى **بالمحددات البسيطة (Simple Selectors)** (ص86).

**1. تحديد العنصر من خلال اسمه** (ص86)
في حال أردت إضافة خصائص CSS لكل العناصر التي تملك اسم معين، **أذكر اسم العنصر فقط** وعندها سيتم إضافة الخصائص التي وضعتها **لجميع العناصر التي تملك نفس الاسم**. في المثال التالي جميع الفقرات تظهر باللون الأحمر في المنتصف.
```html
<!DOCTYPE html>
<html>
    <head>
        <style>
            p {
                color: red;
                text-align: center;
            }
        </style>
    </head>
    <body>
        <h1>H1 is not selected</h1>
        <p>P is selected.</p>
        <div>
            <p>Nested P is also selected.</p>
        </div>
    </body>
</html>
```
(الناتج: H1 is not selected عادي، والفقرتان بالأحمر في المنتصف، ومنها الفقرة المتداخلة داخل div)

**2. تحديد العنصر بواسطة الخاصيّة class** (ص87)
- يمكن إضافة الخاصيّة class **لجميع عناصر HTML**. هذه الخاصيّة تمكنك من الوصول للعنصر من خلال أسم الكلاس الذي تمرره لها كقيمة. لتعريف خصائص للكلاس في CSS **أكتب نقطة . ويليها مباشرةً إسم الكلاس**.
- في المثال التالي تم إضافة الخصائص التي وضعناها للكلاس center لجميع العناصر التي تملك نفس إسم الكلاس. إذن كل عنصر يستخدم `class="center"` سيتم عرضه بلون أحمر وفي الوسط.
```html
<!DOCTYPE html>
<html>
    <head>
        <style>
            .center {
            color: red;
            text-align: center;
        }
        </style>
    </head>
    <body>
        <h1 class="center">H1 is selected</h1>
        <p class="center">P is selected.</p>
        <p>This P is not selected.</p>
    </body>
</html>
```

**3. تحديد العنصر بواسطة الخاصيّة id** (ص88)
- يمكن إضافة الخاصيّة id لجميع عناصر HTML. **يجب إعطاء هذه الخاصيّة قيمة فريدة**. هذه الخاصيّة تمكنك من الوصول للعنصر من خلال أسم المعرف الذي تمرره لها كقيمة. لتعريف خصائص لعنصر عن طريق id هذا العنصر **أكتب علامة هاشتاق # ويليه مباشرةً قيمة الخاصية id**.
- في المثال التالي تم إضافة الخصائص التي وضعناها في #demo للوسم الذي يملك id قيمته demo وبالتالي سيتم عرضه بلون أزرق في الوسط.
```html
<!DOCTYPE html>
<html>
    <head>
        <style>
            #demo {
                color: blue;
                text-align: center;
            }
        </style>
    </head>
    <body>
        <p id="demo">This P is selected.</p>
        <p>This P is not selected.</p>
    </body>
</html>
```
- **ملاحظة:** يمكن تحديد **أكثر من عنصر في وقت واحد** وإعطاؤهم نفس الخصائص بشرط **فصل العناصر بفاصلة (,)**. **مثال:** `p, h1 {color: red;}`

[فخ] **class** يُكتب في CSS بـ **نقطة** (`.center`) ويمكن أن يتكرر لعدة عناصر. **id** يُكتب بـ **#** (`#demo`) ويجب أن تكون قيمته **فريدة**.
[رابط] خاصية id نفسها تُستخدم في روابط HTML للانتقال لعنصر داخل الصفحة: `href="#section2"` (ص15).

## 3.4 خصائص الخطوط (ص89–91)
- أي نص يتم عرضه في الصفحة سواء كان عنوان، فقرة، مربع نص، زر، رابط فإنه يجب تحديد **نوع وحجم الخط (Font)** الخاص به حتى يظهر بشكل واضح للمستخدم ومناسب لتصميم الصفحة بشكل عام (ص89).

**الخاصية font-family:** تستخدم لتحديد **نوع الخط** ونضع اسم الخط كقيمة لها (ص89).
```html
<!DOCTYPE html>
<html>
    <head>
        <style>
            h1, p {
                font-family: Tahoma, "Courier New", sans-serif;
            }
        </style>
    </head>
    <body>
        <h1>CSS font fallback</h1>
        <p>This paragraph will try to use first font found in user system.</p>
        <p>You should always use some fonts as fallback.</p>
    </body>
</html>
```
**ملاحظات:**
- يمكنك وضع **أكثر من خط** كقيمة للخاصية font-family مع وضع فاصلة بينهم. وعندها يقوم المتصفح بمحاولة استخدام **الخط الأول**، ولم يجده سيستخدم الخط التالي الموضوع بعده وهكذا. إن لم يكن أحد هذه الخطوط متاحًا في جهازك فإن المتصفح سيستخدم **الخط الافتراضي**.
- إذا كان يتألف من **أكثر من كلمة وبينها مسافة فارغة**، يجب وضعه بين `' '` أو `" "`.

**الخاصية font-size:** تستخدم لتحديد **حجم الخط** ونضع رقم يتبعه وحدة قياس معينة ليحدد حجم الخط. كأمثلة لوحدات القياس، الوحدة **px وتعني بيكسل** أما الوحدة **% فهي تجعل حجم الخط يتحدد بشكل مئوي** وبالتالي يتغير **نسبةً لحجم العنصر الأب** الموضوع فيه (ص90).
```html
<!DOCTYPE html>
<html>
    <head>
        <style>
            body {
                font-size: 16px;
            }
            p {
                font-size: 87.5%;  /* 87.5% / 16 = 14px */
            }
        </style>
    </head>
    <body>
        <p>If you change the font size in the parent
        element which is the body,font sizes set in
        % unit will change automatically.</p>
    </body>
</html>
```
[مذاكرة] تعليق الكود في السلايد مكتوب `/* 87.5% / 16 = 14px */` كما هو. والحساب المقصود: 87.5% من 16px = 14px.

**الخاصية font-style:** تستخدم لتحديد ما إن كان الخط سيظهر **بشكل مائل أو عادي** وتأخذ الخاصية إحدى القيمتين **italic لإمالة الخط أو normal** والتي تظهر الخط بشكل عادي (ص91).

**الخاصية font-weight:** تستخدم لتحديد ما إن كان الخط سيظهر **بشكل عريض أو عادي** وتأخذ الخاصية إحدى القيم **bold لجعل الخط عريض و normal** والتي تظهر الخط بشكل عادي أو رقمًا وهنا نقصد وضع رقم يحدد درجة عرض الخط، فمثلًا **حجم الخط normal يمكن كتابته 400** وحجم الخط **bold يمكن كتابته 700** (ص91).
```html
<!DOCTYPE html>
<html>
    <head>
        <style>
            .italicThick {
                font-style: italic;
                font-weight: bold;
            }
        </style>
    </head>
    <body>
        <p>This paragraph is shown in normal style.</p>
        <p class="italicThick">This paragraph is shown in italic Thick style.</p>
    </body>
</html>
```
[فخ] **font-style** للميلان (italic/normal)، و**font-weight** للعرض (bold/normal أو رقم: normal = **400** و bold = **700**).
[رابط] في HTML الوسمان `<i>` و`<em>` للمائل و`<b>` و`<strong>` للعريض (ص13)، وفي CSS يتم ذلك بـ font-style وfont-weight.

## 3.5 خصائص القوائم (ص92–93)
- **الخاصية list-style-type** تحدد نوع الترقيم الذي سيظهر في **القائمة المرتبة** باستخدام وتمرير إحدى القيم التالية لها (ص92):
  - **decimal** لإظهار ترقيم 1. 2. 3.
  - **lower-alpha** لإظهار ترقيم على شكل أحرف إنجليزية صغيرة الحجم a, b, c.
  - **upper-alpha** لإظهار ترقيم على شكل أحرف إنجليزية كبيرة الحجم A, B, C.
  - **lower-roman** لإظهار ترقيم على شكل أحرف رومانية صغيرة الحجم i, ii, iii.
  - **upper-roman** لإظهار ترقيم على شكل أحرف رومانية كبيرة الحجم I, II, III.
- **الخاصية list-style-type** تحدد أيضًا نوع التنقيط الذي سيظهر في **القائمة الغير مرتبة** باستخدام وتمرير إحدى القيم التالية لها (ص92):
  - **disc** لإظهار دائرة.
  - **circle** لإظهار دائرة فارغة.
  - **square** لإظهار مربع.
- **الخاصية list-style-image** تحدد **صورة صغيرة** في بداية كل عنصر بدلًا من التنقيط التقليدي الذي يظهر في القائمة الغير مرتبة باستخدام وتمرير القيمة التالية لها: **الدالة url()** والتي يكتب بين أقواسها مسار الصورة المراد عرضها في بداية كل عنصر (ص92).

(ص93)
```html
<!DOCTYPE html>
<html>
    <body>
        <h1>Ordered List</h1>
        <ol style = "list-style-type:decimal">
            <li>Web designer</li>
            <li>Front end developer</li>
            <li>Back end developer</li>
        </ol>
        <h1>Unordered List</h1>
        <ul style = "disc">
            <li>Web designer</li>
            <li>Front end developer</li>
            <li>Back end developer</li>
        </ul>
        <h1>The list-style-image Property</h1>
        <ul style = "list-style-image: url('sqpurple.gif')">
            <li>Web designer</li>
            <li>Front end developer</li>
            <li>Back end developer</li>
        </ul>
    </body>
</html>
```
(الناتج: قائمة مرقمة 1. 2. 3.، وقائمة بنقاط، وقائمة بمربعات بنفسجية صغيرة من الصورة)

[فخ] **disc** دائرة (ممتلئة) · **circle** دائرة **فارغة** · **square** مربع.
[مذاكرة] كود مثال القوائم يكتب `style = "disc"` للقائمة غير المرتبة كما هو في السلايد.
[رابط] الرموز الثلاثة (مربع، دائرة، قرص) ذُكرت مع القوائم غير المرتبة في HTML (ص25).

## 3.6 خصائص الألوان (ص94–95)
- كل ما يظهر في صفحة الويب يمكن تلوينه حيث يمكنك تلوين النصوص، خلفية أي عنصر، بالإضافة إلى أنه يمكنك وضع حدود ملونة حول العنصر. هناك **6 طرق** يمكنك اتباعها لتحديد الألوان في CSS **سنشرح منها بالأمثلة 3 طرق** وهي (ص94):

**1. كتابة إسم اللون** (ص94): هذا الأسلوب يكون بكتابة إسم اللون فقط مع العلم أن CSS فيها **140 لون جاهز** يمكنك استخدامهم بواسطة أسمائهم. فيما يلي بعض أسماء الألوان:
Red - Blue - Green - Yellow - Orange - Brown - Purple - Cyan - Crimson - Cadetblue - OrangeRed - Tomato - DodgerBlue - MediumSeaGreen - SlateBlue - Pink - Violet – Black
```html
<!DOCTYPE html>
<html>
    <head>
    </head>
    <body>
        <p style="color:Tomato;">Tomato color</p>
        <p style="color:DodgerBlue;">DodgerBlue color</p>
        <p style="color:MediumSeaGreen;">MediumSeaGreen color</p>
    </body>
</html>
```
- الخاصية **color** تستخدم لتغيير لون العنصر أما الخاصية **background-color** فتستخدم لتغيير لون خلفية العنصر (ص94).

**2. استخدام نظام العد السادس عشر** (ص95): يمثل اللون بوضع **رمز المربع #** ويليه **6 أرقام من النظام الست عشري** (رقم بين 0-9 وحرف بين A-F) **اثنين للون الأحمر واثنين للون الأخضر واثنين للون الأزرق** تمثّل اللون الذي سيتم عرضه.
```html
<!DOCTYPE html>
<html>
    <head>
    </head>
    <body>
        <p style="color:#FF6347;">First paragraph</p>
        <p style="color:#1E90FF;">Second paragraph</p>
        <p style="color:#3CB371;">Third paragraph</p>
    </body>
</html>
```
**3. تحديد درجة اللون باستخدام الدالة RGB** (ص95): يكون بتمرير **ثلاث أعداد بين 0-255** للدالة `rgb()` مع وضع فاصلة بين كل عددين. **العدد الأول** الذي يتم تمريره لها يمثل درجة **الأحمر** و**الثاني** درجة **الأخضر** و**الثالث** درجة **الأزرق**.
```html
<!DOCTYPE html>
<html>
    <head>
    </head>
    <body>
        <p style="color:rgb(255, 99, 71)">First paragraph</p>
        <p style="color:rgb(30, 144, 255);">Second paragraph</p>
        <p style="color:rgb(60, 179, 113);">Third paragraph</p>
    </body>
</html>
```
[فخ] الطرق **6** وشُرح منها **3**: الاسم (140 لونًا جاهزًا) · Hex (# و6 خانات: أحمر أخضر أزرق) · rgb() (ثلاثة أعداد 0–255 بنفس الترتيب).
[مذاكرة] أمثلة الأسماء وhex وrgb هي الألوان نفسها: Tomato = #FF6347 = rgb(255, 99, 71) · DodgerBlue = #1E90FF = rgb(30, 144, 255) · MediumSeaGreen = #3CB371 = rgb(60, 179, 113). (المطابقة ظاهرة من تطابق ألوان صور النواتج في السلايدات)

## 3.7 خصائص الخلفيات (ص96)
- **الخاصية background-image** تستخدم لإضافة **صورة كخلفية للعنصر** ومن ثم نمرر لها مسار الصورة عن طريق **الدالة url('')**.
- **افتراضيًا** عند إضافة صورة كخلفية سواء لعنصر محدد أو للصفحة بأكملها فإنها **تظل تكرر نفسها حتى تملئ كل خلفية الشيء** الموضوعة فيه ولكنك بالطبع تستطيع استخدام **الخاصية background-repeat** مستخدمًا القيمة **no-repeat** إذا أردت جعلها **لا تكرر نفسها** أو **repeat-x** إذا أردت جعلها تكرر **أفقيًا فقط** أو **repeat-y** إذا أردت جعلها تكرر **عموديًا فقط** أو **repeat** إذا أردت جعلها تكرر نفسها حتى تملئ كل الشاشة.
- في المثال التالي وضعنا الصورة **paper.gif** كخلفية للصفحة **ستظل تكرر نفسها** حتى تملئ كل الشاشة، الصورة **img_tree.gif لن تكرر**.
```html
<!DOCTYPE html>
<html>
    <head>
        <style>
            body {
                background-image:url("img_tree.gif"), url("paper.gif");
                background-repeat: no-repeat, repeat;
            }
        </style>
    </head>
    <body>

    </body>
</html>
```
[فخ] repeat-**x** = **أفقي** · repeat-**y** = **عمودي**. والقيمتان في `background-repeat` تقابلان الصورتين بالترتيب: img_tree.gif ← no-repeat و paper.gif ← repeat.

## 3.8 خصائص محاذاة النص (ص97)
- **الخاصية text-indent** تستخدم لإضافة **مسافة بادئة** بمقدار محدد في **بداية السطر الأول** في النص وتكون قيمتها رقمًا متبوعًا بوحدة القياس.
- **الخاصية text-align** تستخدم لمحاذاة النص وتأخذ القيم **left** لمحاذاة النص نحو اليسار أو **right** لمحاذاة النص نحو اليمين أو **center** لمحاذاة النص في المنتصف أو **justify** لمحاذاة النص من الجانبين.
- **الخاصية float** تستخدم لتحديد **جهة التدفق (التعويم)**، أي لتحديد الجهة التي سيظهر العنصر فيها. ونمرر لها القيمة **left** لجعل العنصر يتدفق إلى الناحية اليسرى بالنسبة للعنصر الأب الموجود فيه أو **right** لجعل العنصر يتدفق إلى الناحية اليمنى بالنسبة للعنصر الأب الموجود فيه.
```html
<!DOCTYPE html>
<html>
    <body>
        <img src="paper.gif" style="float: right;"/>
        <p style="text-align: center; text-indent: 50px;">
            The image is floating at the right of the
            P element and the text is trying to be
            visible on all available places next to
            the image.
        </p>
    </body>
</html>
```
[فخ] **justify** = محاذاة من **الجانبين**. و**text-indent** للسطر **الأول** فقط.

## 3.9 العنصران div و span (ص98)
- العنصر **span** عبارة عن **حاوية ضمن عنصر** (نص فقرة مثلًا) تستخدم **لتمييز جزء منه**. يشبه العنصر span إلى حد كبير العنصر div، ولكن **div هو بمثابة حاوية لمجموعة من العناصر**.
- استخدام خصائص CSS مع كلا العنصرين يمكنا من تغيير تصميم (مظهر أو تنسيق) محتواهما.
```html
<!DOCTYPE html>
<html>
    <body>
        <h1>The span element</h1>
        <p>My mother has <span style="color:blue;font-weight:bold;">blue</span>
        eyes.</p>

        <h1>The div element</h1>
        <div style="background-color:green;color:yellow;">
            <h2>London</h2>

            <p>London is the capital city of England. It is the most populous city in the United
                Kingdom, with a metropolitan area of over 13 million inhabitants.</p>

            <p>Standing on the River Thames, London has been a major settlement for two millennia,
                its history going back to its founding by the Romans, who named it Londinium.</p>
        </div>
    </body>
</html>
```
(الناتج: كلمة blue وحدها زرقاء عريضة داخل الجملة، ومربع أخضر نصوصه صفراء يضم العنوان والفقرتين)

[فخ] **span** يميّز **جزءًا داخل** عنصر (كلمة في فقرة)، و**div** حاوية **لمجموعة عناصر**.
