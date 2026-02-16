import React from "react";
import { Lock, Mail, Phone, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Formik } from "formik";
import { object, string } from "yup";
import { TextField } from "./TextField";

const schema = object().shape({
  role: string().required("Required"),
  gender: string(),
  name: string().required("Required"),
  email: string().email("Invalid Email").required("Required"),
  phone: string().min(10, "10 numbers required").required("Required"),
  temp_password: string()
    .min(8, "Too short")
    .matches(/[A-Z]/, "Password must contain at least one uppercase letter")
    .matches(/[0-9]/, "Password must contain at number")
    .matches(
      /[!@#%^*(),.":|]/,
      'Password must contain at least one special character (!@#%^*(),.":|])',
    )
    .required("Required"),
});

type SignUpFormProps = {
  errorMessage?: string | null;
  buttonText: string;
  onSubmit: (event: any) => void;
  afterForm?: React.ReactNode;
  beforeForm?: React.ReactNode;
};

const SignUpForm: React.FC<SignUpFormProps> = ({
  onSubmit,
  errorMessage,
  buttonText,
  beforeForm,
  afterForm,
}) => {
  return (
    <>
      {beforeForm}
      <Formik
        initialValues={{
          role: "user",
          name: "",
          email: "",
          phone: "",
          temp_password: "",
          gender: "male",
          countryCode: "+91", // Add countryCode to initial values
          phoneNumber: "",    // Add phoneNumber to initial values
        }}
        validationSchema={schema}
        onSubmit={onSubmit}
      // onSubmit={console.log}
      >
        {({ handleSubmit, setFieldValue, errors, values }) => (
          <form className="flex flex-col gap-2" onSubmit={handleSubmit}>
            <div>
              <TextField
                icon={
                  <User className="absolute left-3 h-5 w-5 text-gray-400" />
                }
                placeholder="Name"
                name="name"
                error={errors.name}
                onChange={(s) => setFieldValue("name", s)}
              />
            </div>
            <div>
              <TextField
                icon={
                  <Mail className="absolute left-3 h-5 w-5 text-gray-400" />
                }
                placeholder="E-mail"
                name="email"
                type="email"
                error={errors.email}
                onChange={(s) => setFieldValue("email", s)}
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <select
                  className="block h-10 w-48 rounded-md border border-gray-300 bg-white px-2 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-primary dark:bg-input"
                  value={values.countryCode}
                  onChange={e => {
                    setFieldValue("countryCode", e.target.value);
                    setFieldValue("phone", `${e.target.value}${values.phoneNumber}`);
                  }}
                  name="countryCode"
                >
                  <option value="+93">+93 (Afghanistan)</option>
                  <option value="+355">+355 (Albania)</option>
                  <option value="+213">+213 (Algeria)</option>
                  <option value="+376">+376 (Andorra)</option>
                  <option value="+244">+244 (Angola)</option>
                  <option value="+54">+54 (Argentina)</option>
                  <option value="+374">+374 (Armenia)</option>
                  <option value="+61">+61 (Australia)</option>
                  <option value="+43">+43 (Austria)</option>
                  <option value="+994">+994 (Azerbaijan)</option>
                  <option value="+973">+973 (Bahrain)</option>
                  <option value="+880">+880 (Bangladesh)</option>
                  <option value="+375">+375 (Belarus)</option>
                  <option value="+32">+32 (Belgium)</option>
                  <option value="+501">+501 (Belize)</option>
                  <option value="+229">+229 (Benin)</option>
                  <option value="+975">+975 (Bhutan)</option>
                  <option value="+591">+591 (Bolivia)</option>
                  <option value="+387">+387 (Bosnia and Herzegovina)</option>
                  <option value="+267">+267 (Botswana)</option>
                  <option value="+55">+55 (Brazil)</option>
                  <option value="+673">+673 (Brunei)</option>
                  <option value="+359">+359 (Bulgaria)</option>
                  <option value="+226">+226 (Burkina Faso)</option>
                  <option value="+257">+257 (Burundi)</option>
                  <option value="+855">+855 (Cambodia)</option>
                  <option value="+237">+237 (Cameroon)</option>
                  <option value="+1">+1 (Canada)</option>
                  <option value="+238">+238 (Cape Verde)</option>
                  <option value="+236">+236 (Central African Republic)</option>
                  <option value="+235">+235 (Chad)</option>
                  <option value="+56">+56 (Chile)</option>
                  <option value="+86">+86 (China)</option>
                  <option value="+57">+57 (Colombia)</option>
                  <option value="+269">+269 (Comoros)</option>
                  <option value="+506">+506 (Costa Rica)</option>
                  <option value="+385">+385 (Croatia)</option>
                  <option value="+53">+53 (Cuba)</option>
                  <option value="+357">+357 (Cyprus)</option>
                  <option value="+420">+420 (Czech Republic)</option>
                  <option value="+45">+45 (Denmark)</option>
                  <option value="+253">+253 (Djibouti)</option>
                  <option value="+1">+1 (Dominican Republic)</option>
                  <option value="+593">+593 (Ecuador)</option>
                  <option value="+20">+20 (Egypt)</option>
                  <option value="+503">+503 (El Salvador)</option>
                  <option value="+240">+240 (Equatorial Guinea)</option>
                  <option value="+291">+291 (Eritrea)</option>
                  <option value="+372">+372 (Estonia)</option>
                  <option value="+251">+251 (Ethiopia)</option>
                  <option value="+679">+679 (Fiji)</option>
                  <option value="+358">+358 (Finland)</option>
                  <option value="+33">+33 (France)</option>
                  <option value="+241">+241 (Gabon)</option>
                  <option value="+220">+220 (Gambia)</option>
                  <option value="+995">+995 (Georgia)</option>
                  <option value="+49">+49 (Germany)</option>
                  <option value="+233">+233 (Ghana)</option>
                  <option value="+30">+30 (Greece)</option>
                  <option value="+502">+502 (Guatemala)</option>
                  <option value="+224">+224 (Guinea)</option>
                  <option value="+245">+245 (Guinea-Bissau)</option>
                  <option value="+592">+592 (Guyana)</option>
                  <option value="+509">+509 (Haiti)</option>
                  <option value="+504">+504 (Honduras)</option>
                  <option value="+852">+852 (Hong Kong)</option>
                  <option value="+36">+36 (Hungary)</option>
                  <option value="+354">+354 (Iceland)</option>
                  <option value="+91">+91 (India)</option>
                  <option value="+62">+62 (Indonesia)</option>
                  <option value="+98">+98 (Iran)</option>
                  <option value="+964">+964 (Iraq)</option>
                  <option value="+353">+353 (Ireland)</option>
                  <option value="+972">+972 (Israel)</option>
                  <option value="+39">+39 (Italy)</option>
                  <option value="+81">+81 (Japan)</option>
                  <option value="+962">+962 (Jordan)</option>
                  <option value="+7">+7 (Kazakhstan)</option>
                  <option value="+254">+254 (Kenya)</option>
                  <option value="+82">+82 (South Korea)</option>
                  <option value="+965">+965 (Kuwait)</option>
                  <option value="+996">+996 (Kyrgyzstan)</option>
                  <option value="+856">+856 (Laos)</option>
                  <option value="+371">+371 (Latvia)</option>
                  <option value="+961">+961 (Lebanon)</option>
                  <option value="+231">+231 (Liberia)</option>
                  <option value="+218">+218 (Libya)</option>
                  <option value="+423">+423 (Liechtenstein)</option>
                  <option value="+370">+370 (Lithuania)</option>
                  <option value="+352">+352 (Luxembourg)</option>
                  <option value="+853">+853 (Macau)</option>
                  <option value="+389">+389 (North Macedonia)</option>
                  <option value="+261">+261 (Madagascar)</option>
                  <option value="+265">+265 (Malawi)</option>
                  <option value="+60">+60 (Malaysia)</option>
                  <option value="+960">+960 (Maldives)</option>
                  <option value="+223">+223 (Mali)</option>
                  <option value="+356">+356 (Malta)</option>
                  <option value="+230">+230 (Mauritius)</option>
                  <option value="+52">+52 (Mexico)</option>
                  <option value="+373">+373 (Moldova)</option>
                  <option value="+377">+377 (Monaco)</option>
                  <option value="+976">+976 (Mongolia)</option>
                  <option value="+212">+212 (Morocco)</option>
                  <option value="+258">+258 (Mozambique)</option>
                  <option value="+95">+95 (Myanmar)</option>
                  <option value="+264">+264 (Namibia)</option>
                  <option value="+977">+977 (Nepal)</option>
                  <option value="+31">+31 (Netherlands)</option>
                  <option value="+64">+64 (New Zealand)</option>
                  <option value="+505">+505 (Nicaragua)</option>
                  <option value="+227">+227 (Niger)</option>
                  <option value="+234">+234 (Nigeria)</option>
                  <option value="+47">+47 (Norway)</option>
                  <option value="+968">+968 (Oman)</option>
                  <option value="+92">+92 (Pakistan)</option>
                  <option value="+507">+507 (Panama)</option>
                  <option value="+595">+595 (Paraguay)</option>
                  <option value="+51">+51 (Peru)</option>
                  <option value="+63">+63 (Philippines)</option>
                  <option value="+48">+48 (Poland)</option>
                  <option value="+351">+351 (Portugal)</option>
                  <option value="+974">+974 (Qatar)</option>
                  <option value="+40">+40 (Romania)</option>
                  <option value="+7">+7 (Russia)</option>
                  <option value="+250">+250 (Rwanda)</option>
                  <option value="+966">+966 (Saudi Arabia)</option>
                  <option value="+221">+221 (Senegal)</option>
                  <option value="+65">+65 (Singapore)</option>
                  <option value="+421">+421 (Slovakia)</option>
                  <option value="+386">+386 (Slovenia)</option>
                  <option value="+27">+27 (South Africa)</option>
                  <option value="+34">+34 (Spain)</option>
                  <option value="+94">+94 (Sri Lanka)</option>
                  <option value="+249">+249 (Sudan)</option>
                  <option value="+46">+46 (Sweden)</option>
                  <option value="+41">+41 (Switzerland)</option>
                  <option value="+963">+963 (Syria)</option>
                  <option value="+886">+886 (Taiwan)</option>
                  <option value="+992">+992 (Tajikistan)</option>
                  <option value="+255">+255 (Tanzania)</option>
                  <option value="+66">+66 (Thailand)</option>
                  <option value="+216">+216 (Tunisia)</option>
                  <option value="+90">+90 (Turkey)</option>
                  <option value="+993">+993 (Turkmenistan)</option>
                  <option value="+256">+256 (Uganda)</option>
                  <option value="+380">+380 (Ukraine)</option>
                  <option value="+971">+971 (United Arab Emirates)</option>
                  <option value="+44">+44 (United Kingdom)</option>
                  <option value="+1">+1 (United States)</option>
                  <option value="+598">+598 (Uruguay)</option>
                  <option value="+998">+998 (Uzbekistan)</option>
                  <option value="+58">+58 (Venezuela)</option>
                  <option value="+84">+84 (Vietnam)</option>
                  <option value="+967">+967 (Yemen)</option>
                  <option value="+260">+260 (Zambia)</option>
                  <option value="+263">+263 (Zimbabwe)</option>
                </select>

                <input
                  className="block h-10 w-full rounded-md border border-gray-300 px-4 py-2 text-sm shadow-sm dark:bg-input"
                  placeholder="Phone"
                  name="phoneNumber"
                  type="tel"
                  value={values.phoneNumber}
                  onChange={e => {
                    // Only allow numbers
                    const val = e.target.value.replace(/[^0-9]/g, "");
                    setFieldValue("phoneNumber", val);
                    setFieldValue("phone", `${values.countryCode}${val}`);
                  }}
                  maxLength={15}
                />
              </div>
              <span className="h-1 text-xs text-destructive dark:text-orange-500">{errors.phone}</span>
            </div>
            <div className="mt-5">
              <TextField
                icon={
                  <Lock className="absolute left-3 h-5 w-5 text-gray-400" />
                }
                placeholder="Password"
                name="temp_password"
                type="password"
                error={errors.temp_password}
                onChange={(s) => setFieldValue("temp_password", s)}
              />
            </div>
            <span className="text-xs text-destructive">{errorMessage}</span>
            <Button
              variant="secondary"
              className="w-full rounded-full text-white hover:bg-primary"
            >
              {buttonText}
            </Button>
          </form>
        )}
      </Formik>
      {afterForm}
    </>
  );
};

export default SignUpForm;
