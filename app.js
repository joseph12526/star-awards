import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const config = window.STAR_CONFIG || {};
const ready = config.supabaseUrl?.startsWith("https://") &&
              config.supabaseAnonKey && !config.supabaseAnonKey.includes("YOUR_");
const categoryId = "11111111-1111-4111-8111-111111111111";
const storageKey = `star-awards-voter-${categoryId}`;
const $ = (id) => document.getElementById(id);
const nomineeBox = $("nominees");
const voteButton = $("vote-button");
const banner = $("status-banner");
let selectedNominee = null;
let nominees = [];
let supabase = null;

function showBanner(message, type = "") {
  banner.textContent = message;
  banner.className = `notice ${type}`;
}
function hideBanner() { banner.className = "notice hidden"; }
function toast(message) {
  const el = $("toast"); el.textContent = message; el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2800);
}
function getVoterToken() {
  let token = localStorage.getItem(storageKey);
  if (!token) {
    token = crypto.randomUUID();
    localStorage.setItem(storageKey, token);
  }
  return token;
}
function renderNominees() {
  nomineeBox.innerHTML = "";
  nominees.forEach((nominee) => {
    const label = document.createElement("label");
    label.className = "nominee";
    const radio = document.createElement("input");
    radio.type = "radio"; radio.name = "nominee"; radio.value = nominee.id;
    radio.addEventListener("change", () => {
      selectedNominee = nominee.id;
      document.querySelectorAll(".nominee").forEach(el => el.classList.remove("selected"));
      label.classList.add("selected");
      voteButton.disabled = false;
    });
    const name = document.createElement("span");
    name.className = "nominee-name"; name.textContent = nominee.name;
    const hint = document.createElement("span");
    hint.className = "nominee-hint"; hint.textContent = "SELECT";
    label.append(radio, name, hint); nomineeBox.append(label);
  });
}
async function loadResults() {
  const { data, error } = await supabase.rpc("get_star_vote_counts", { p_category_id: categoryId });
  if (error) {
    $("results").innerHTML = '<p class="muted">Could not load vote totals. Check your database setup.</p>';
    return;
  }
  const total = (data || []).reduce((sum, row) => sum + Number(row.vote_count), 0);
  $("results").innerHTML = "";
  (data || []).forEach(row => {
    const count = Number(row.vote_count);
    const percent = total ? Math.round(count / total * 100) : 0;
    const line = document.createElement("div"); line.className = "result-row";
    const name = document.createElement("span"); name.className = "result-name"; name.textContent = row.nominee_name;
    const track = document.createElement("div"); track.className = "bar-track";
    const fill = document.createElement("div"); fill.className = "bar-fill"; fill.style.width = `${percent}%`; track.append(fill);
    const number = document.createElement("span"); number.className = "result-number"; number.textContent = String(count);
    line.append(name, track, number); $("results").append(line);
  });
  if (!data?.length) $("results").innerHTML = '<p class="muted">No votes have been recorded yet.</p>';
}
async function init() {
  if (!ready) {
    nomineeBox.innerHTML = '<p class="loading">Connect Supabase to load live nominees. Follow SETUP.md.</p>';
    showBanner("The website design is ready. Add your Supabase project URL and anon key in config.js, then run database.sql.", "error");
    voteButton.disabled = true;
    return;
  }
  supabase = createClient(config.supabaseUrl, config.supabaseAnonKey);
  const { data, error } = await supabase.from("star_nominees")
    .select("id,name").eq("category_id", categoryId).eq("active", true).order("display_order");
  if (error) {
    nomineeBox.innerHTML = '<p class="loading">Could not load nominees.</p>';
    showBanner("Unable to connect to the voting database. Check your Supabase setup and table policies.", "error");
    return;
  }
  nominees = data || [];
  renderNominees();
  if (!nominees.length) nomineeBox.innerHTML = '<p class="loading">No active nominees have been added yet.</p>';
  const token = localStorage.getItem(storageKey);
  if (token) {
    const { data: existing, error: checkError } = await supabase.rpc("star_has_voted", { p_category_id: categoryId, p_voter_token: token });
    if (!checkError && existing === true) {
      showBanner("This browser has already voted in this category. Thank you for supporting STAR Awards!", "success");
      voteButton.disabled = true;
      document.querySelectorAll('input[name="nominee"]').forEach(el => el.disabled = true);
    }
  }
  await loadResults();
}
voteButton.addEventListener("click", async () => {
  if (!selectedNominee || !supabase) return;
  voteButton.disabled = true;
  voteButton.textContent = "Submitting…";
  const { data, error } = await supabase.rpc("cast_star_vote", {
    p_category_id: categoryId,
    p_nominee_id: selectedNominee,
    p_voter_token: getVoterToken()
  });
  voteButton.innerHTML = 'Submit my vote <span>→</span>';
  if (error) {
    showBanner("Your vote could not be submitted. Please try again. " + error.message, "error");
    voteButton.disabled = false;
    return;
  }
  if (data === "already_voted") {
    showBanner("A vote has already been recorded from this browser for this category.", "error");
    document.querySelectorAll('input[name="nominee"]').forEach(el => el.disabled = true);
  } else {
    showBanner("Thank you! Your vote has been recorded for STAR Awards.", "success");
    document.querySelectorAll('input[name="nominee"]').forEach(el => el.disabled = true);
    toast("Your vote has been submitted. Thank you!");
  }
  selectedNominee = null;
  await loadResults();
});
init();
